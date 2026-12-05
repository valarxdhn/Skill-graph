import skills from "../../data/skills.json" with { type: "json" };

function normalizeTopic(value) {
  return String(value || "").toLocaleLowerCase().trim();
}

export function findMatchingCatalogSkill(topic) {
  const lower = normalizeTopic(topic);
  return (
    skills.find((skill) => {
      if (skill.id === lower || skill.name.toLocaleLowerCase() === lower) return true;
      return (skill.aliases || []).some((alias) => lower.includes(alias.toLocaleLowerCase()));
    }) || null
  );
}

export function buildTeachingContext({
  topic,
  language = "javascript",
  learnerLevel = "beginner",
  knownConcepts = [],
  history = [],
  studentSkills = [],
  studentModel = null,
}) {
  const lowerTopic = normalizeTopic(topic);
  const topicHistory = history
    .filter((record) => normalizeTopic(record.topic) === lowerTopic)
    .slice(-8);

  const catalogSkill = findMatchingCatalogSkill(topic);
  const knownSet = new Set([
    ...knownConcepts.map((c) => normalizeTopic(c)),
    ...studentSkills
      .filter((s) => s.status === "verified")
      .map((s) => normalizeTopic(s.skillId)),
  ]);

  const missingPrerequisites = catalogSkill
    ? (catalogSkill.prerequisites || []).filter((prereqId) => !knownSet.has(normalizeTopic(prereqId)))
    : [];

  const previousMisconceptions = topicHistory.flatMap((record) => record.misconceptions || []);
  const modelTopic = studentModel?.topics?.[lowerTopic] || null;

  return {
    topic,
    normalizedTopic: lowerTopic,
    language,
    requestedLevel: learnerLevel,
    knownConcepts,
    topicHistory,
    catalogSkill,
    missingPrerequisites,
    previousMisconceptions,
    modelTopic,
    attemptCount: topicHistory.length,
    latestRecord: topicHistory.at(-1) || null,
  };
}
