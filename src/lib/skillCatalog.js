import { getStudentSkillAnalysis } from "./studentSkillAnalysis.js";

export const SKILL_CATEGORY_LABELS = {
  "programming-basics": "Programming Basics",
  dsa: "Data Structures & Algorithms",
  languages: "Languages",
  web: "Web Development",
  database: "Database",
  "ai-ml": "AI & Machine Learning",
  tools: "Tools",
  "cs-fundamentals": "Computer Science Fundamentals",
};

export function buildSkillRows(skills = [], studentSkills = [], attempts = []) {
  if (!Array.isArray(skills)) return [];

  const studentSkillById = new Map(
    (Array.isArray(studentSkills) ? studentSkills : []).map((skill) => [skill.skillId, skill])
  );

  return skills.map((skill) => {
    const studentSkill = studentSkillById.get(skill.id) || null;
    const analysis = getStudentSkillAnalysis(skill.id, studentSkills, attempts);
    return {
      skill,
      studentSkill,
      status: analysis.status,
      score: analysis.score,
      source: analysis.source,
    };
  });
}

export function filterSkillRows(rows = [], filters = {}) {
  const query = typeof filters.query === "string" ? filters.query.trim().toLocaleLowerCase() : "";
  const category = filters.category || "all";
  const status = filters.status || "all";

  return rows.filter(({ skill, status: skillStatus }) => {
    const searchableText = [skill.name, ...(skill.aliases || [])]
      .join(" ")
      .toLocaleLowerCase();
    return (
      (!query || searchableText.includes(query)) &&
      (category === "all" || skill.category === category) &&
      (status === "all" || skillStatus === status)
    );
  });
}

export function summarizeStudentSkills(rows = []) {
  const selectedSkills = rows.filter(
    ({ studentSkill, status }) => studentSkill && status !== "missing"
  );

  return {
    total: selectedSkills.length,
    claimed: selectedSkills.filter(({ status }) => status === "claimed").length,
    verified: selectedSkills.filter(({ status }) => status === "verified").length,
    needsWork: selectedSkills.filter(({ status }) => status === "needs-work").length,
  };
}
