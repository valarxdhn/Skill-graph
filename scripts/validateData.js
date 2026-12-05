import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CareersFileSchema,
  LessonSchema,
  QuestionsFileSchema,
  SkillsFileSchema,
} from "../src/lib/schemas.js";
import { hasCycle } from "../src/lib/graph.js";
import { MIN_QUESTIONS } from "../src/lib/scoring.js";

/**
 * Validate all SkillGraph datasets and cross-references.
 * Returns an array of human-readable error strings (empty if valid).
 *
 * @param {{ skills: unknown, careers: unknown, questions: unknown, lessons?: unknown[] }} datasets
 * @returns {string[]}
 */
export function validateDatasets({ skills, careers, questions, lessons = [] }) {
  const errors = [];

  const skillsResult = SkillsFileSchema.safeParse(skills);
  if (!skillsResult.success) {
    errors.push(`skills.json schema error: ${skillsResult.error.issues[0]?.message || "invalid"}`);
    return errors;
  }

  const careersResult = CareersFileSchema.safeParse(careers);
  if (!careersResult.success) {
    errors.push(`careers.json schema error: ${careersResult.error.issues[0]?.message || "invalid"}`);
  }

  const questionsResult = QuestionsFileSchema.safeParse(questions);
  if (!questionsResult.success) {
    errors.push(`questions.json schema error: ${questionsResult.error.issues[0]?.message || "invalid"}`);
  }

  const validSkills = skillsResult.data;
  const skillMap = new Map();
  for (const s of validSkills) {
    if (skillMap.has(s.id)) {
      errors.push(`Duplicate skill id: "${s.id}"`);
    } else {
      skillMap.set(s.id, s);
    }
  }

  // Prerequisite integrity & cycle check
  for (const s of validSkills) {
    for (const prereq of s.prerequisites) {
      if (!skillMap.has(prereq)) {
        errors.push(`Skill "${s.id}" references unknown prerequisite "${prereq}"`);
      }
      if (prereq === s.id) {
        errors.push(`Skill "${s.id}" cannot list itself as a prerequisite`);
      }
    }
  }

  if (hasCycle(validSkills)) {
    errors.push("Prerequisite graph contains a cycle");
  }

  // Career integrity
  if (careersResult.success) {
    const careerIds = new Set();
    for (const career of careersResult.data) {
      if (careerIds.has(career.id)) {
        errors.push(`Duplicate career id: "${career.id}"`);
      }
      careerIds.add(career.id);

      const reqSkills = new Set();
      for (const req of career.required) {
        if (!skillMap.has(req.skill)) {
          errors.push(`Career "${career.id}" references unknown skill "${req.skill}"`);
        }
        if (reqSkills.has(req.skill)) {
          errors.push(`Career "${career.id}" lists duplicate required skill "${req.skill}"`);
        }
        reqSkills.add(req.skill);
      }
    }
  }

  // Question integrity
  if (questionsResult.success) {
    const questionIds = new Set();
    const countBySkill = new Map();

    for (const q of questionsResult.data) {
      if (questionIds.has(q.id)) {
        errors.push(`Duplicate question id: "${q.id}"`);
      }
      questionIds.add(q.id);

      const skill = skillMap.get(q.skill);
      if (!skill) {
        errors.push(`Question "${q.id}" references unknown skill "${q.skill}"`);
      } else if (!skill.quizzable) {
        errors.push(`Question "${q.id}" references non-quizzable skill "${q.skill}"`);
      }

      if (q.answerIndex < 0 || q.answerIndex >= q.options.length) {
        errors.push(`Question "${q.id}" has answerIndex ${q.answerIndex} out of range`);
      } else {
        q.options.forEach((opt, idx) => {
          if (idx === q.answerIndex && opt.misconception !== null) {
            errors.push(`Question "${q.id}" correct option ${idx} must have misconception: null`);
          }
          if (idx !== q.answerIndex && (!opt.misconception || !opt.misconception.trim())) {
            errors.push(`Question "${q.id}" wrong option ${idx} is missing a misconception`);
          }
        });
      }

      countBySkill.set(q.skill, (countBySkill.get(q.skill) || 0) + 1);
    }

    for (const s of validSkills) {
      if (s.quizzable) {
        const count = countBySkill.get(s.id) || 0;
        if (count < MIN_QUESTIONS) {
          errors.push(
            `Quizzable skill "${s.id}" has ${count} questions (minimum ${MIN_QUESTIONS} required)`
          );
        }
      }
    }
  }

  // Lesson integrity (for any lesson JSONs present)
  for (const rawLesson of lessons) {
    const lessonRes = LessonSchema.safeParse(rawLesson);
    if (!lessonRes.success) {
      errors.push(`Lesson schema error: ${lessonRes.error.issues[0]?.message || "invalid"}`);
      continue;
    }
    const lesson = lessonRes.data;
    const skill = skillMap.get(lesson.skillId);
    if (!skill) {
      errors.push(`Lesson "${lesson.skillId}" references unknown skill`);
    } else if (!skill.visualLesson) {
      errors.push(`Lesson "${lesson.skillId}" has visualLesson=false in skills.json`);
    }

    if (lesson.predict.atStep < 0 || lesson.predict.atStep >= lesson.steps.length) {
      errors.push(`Lesson "${lesson.skillId}" predict.atStep out of range`);
    }
    if (
      lesson.predict.answerIndex < 0 ||
      lesson.predict.answerIndex >= lesson.predict.options.length
    ) {
      errors.push(`Lesson "${lesson.skillId}" predict.answerIndex out of range`);
    }

    for (const step of lesson.steps) {
      if (!lesson.checkpointNotes[step.checkpoint]) {
        errors.push(
          `Lesson "${lesson.skillId}" missing checkpointNotes for "${step.checkpoint}"`
        );
      }
      for (const [langKey, lang] of Object.entries(lesson.languages)) {
        const lineCount = lang.code.split(/\r?\n/).length;
        const mappedLine = lang.lineMap[step.checkpoint];
        if (mappedLine === undefined) {
          errors.push(
            `Lesson "${lesson.skillId}" language "${langKey}" missing lineMap for "${step.checkpoint}"`
          );
        } else if (mappedLine < 1 || mappedLine > lineCount) {
          errors.push(
            `Lesson "${lesson.skillId}" language "${langKey}" lineMap "${step.checkpoint}" (${mappedLine}) out of bounds (1..${lineCount})`
          );
        }
      }
    }

    if (Array.isArray(lesson.visual.pointerVars)) {
      for (const ptr of lesson.visual.pointerVars) {
        const appears = lesson.steps.some(
          (st) => Object.prototype.hasOwnProperty.call(st.vars, ptr)
        );
        if (!appears) {
          errors.push(`Lesson "${lesson.skillId}" pointerVar "${ptr}" never appears in steps`);
        }
      }
    }
  }

  return errors;
}

function runCli() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const dataDir = path.resolve(__dirname, "../src/data");

  const skills = JSON.parse(fs.readFileSync(path.join(dataDir, "skills.json"), "utf8"));
  const careers = JSON.parse(fs.readFileSync(path.join(dataDir, "careers.json"), "utf8"));
  const questions = JSON.parse(fs.readFileSync(path.join(dataDir, "questions.json"), "utf8"));

  const lessonsDir = path.join(dataDir, "lessons");
  const lessons = fs.existsSync(lessonsDir)
    ? fs
        .readdirSync(lessonsDir)
        .filter((f) => f.endsWith(".json"))
        .map((f) => JSON.parse(fs.readFileSync(path.join(lessonsDir, f), "utf8")))
    : [];

  const errors = validateDatasets({ skills, careers, questions, lessons });
  if (errors.length > 0) {
    console.error("Data validation failed:");
    for (const err of errors) {
      console.error(` - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Data validation passed: ${skills.length} skills, ${careers.length} careers, ${questions.length} questions, ${lessons.length} lessons.`
  );
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runCli();
}
