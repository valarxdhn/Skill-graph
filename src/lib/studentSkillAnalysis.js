import skills from "../data/skills.json" with { type: "json" };
import { expandWithPrerequisites, topologicalOrder } from "./graph.js";
import { analyzeSkillGap } from "./gapAnalysis.js";
import { getSkillStats } from "./scoring.js";

const EMPTY_COUNTS = {
  strong: 0,
  developing: 0,
  missing: 0,
  unverified: 0,
};

export function levelForSelfRating(rating) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new RangeError("Self-rating must be an integer from 1 to 5.");
  }
  if (rating <= 2) return "beginner";
  if (rating === 3) return "intermediate";
  return "advanced";
}

export function toScoringSkills(studentSkills = []) {
  if (!Array.isArray(studentSkills)) return [];

  return studentSkills
    .filter((studentSkill) => studentSkill && studentSkill.status !== "missing")
    .map((studentSkill) => ({
      skillId: studentSkill.skillId,
      level: levelForSelfRating(studentSkill.selfRating),
    }));
}

export function getStudentSkillAnalysis(skillId, studentSkills = [], attempts = []) {
  const record = Array.isArray(studentSkills)
    ? studentSkills.find((studentSkill) => studentSkill?.skillId === skillId) || null
    : null;
  const result = getSkillStats(skillId, toScoringSkills(studentSkills), attempts);
  const selfReportedNeedsWork =
    result.status === "claimed" && record?.status === "needs-work";

  return {
    ...result,
    status: selfReportedNeedsWork ? "needs-work" : result.status,
    source: result.latestAttempt ? "assessment" : record ? "self-reported" : null,
    selfReportedNeedsWork,
  };
}

function categoryForStatus(status) {
  if (status === "verified") return "strong";
  if (status === "needs-work") return "developing";
  if (status === "claimed") return "unverified";
  return "missing";
}

/**
 * Adapt app-state records to the existing deterministic gap and prerequisite logic.
 */
export function analyzeStudentCareerGap(
  career,
  studentSkills = [],
  attempts = [],
  skillCatalog = skills
) {
  const base = analyzeSkillGap(career, toScoringSkills(studentSkills), attempts);
  if (!career || !Array.isArray(career.required) || career.required.length === 0) {
    return { ...base, counts: { ...EMPTY_COUNTS }, prioritySkills: [] };
  }

  const items = base.items.map((item) => {
    const evaluated = getStudentSkillAnalysis(item.skillId, studentSkills, attempts);
    return {
      ...item,
      status: evaluated.status,
      category: categoryForStatus(evaluated.status),
      source: evaluated.source,
      selfReportedNeedsWork: evaluated.selfReportedNeedsWork,
    };
  });
  const counts = items.reduce(
    (result, item) => {
      result[item.category] += 1;
      return result;
    },
    { ...EMPTY_COUNTS }
  );
  const requiredById = new Map(career.required.map((requirement) => [requirement.skill, requirement]));
  const weightBySkillId = Object.fromEntries(
    career.required.map((requirement) => [requirement.skill, requirement.weight])
  );
  const verifiedSkillIds = skillCatalog
    .filter(
      (skill) =>
        getStudentSkillAnalysis(skill.id, studentSkills, attempts).status === "verified"
    )
    .map((skill) => skill.id);
  const targets = items
    .filter((item) => item.category !== "strong")
    .map((item) => item.skillId);
  const priorityIds = topologicalOrder(
    expandWithPrerequisites(targets, skillCatalog, verifiedSkillIds),
    skillCatalog,
    weightBySkillId
  );
  const careerItems = new Map(items.map((item) => [item.skillId, item]));
  const prioritySkills = priorityIds.map((skillId) => {
    const requirement = requiredById.get(skillId);
    const careerItem = careerItems.get(skillId);
    const evaluated = careerItem || getStudentSkillAnalysis(skillId, studentSkills, attempts);
    const status = evaluated.status;

    return {
      skillId,
      status,
      category: careerItem?.category || categoryForStatus(status),
      score: evaluated.score,
      weight: requirement?.weight ?? null,
      isCareerRequirement: Boolean(requirement),
    };
  });

  return { ...base, items, counts, prioritySkills };
}
