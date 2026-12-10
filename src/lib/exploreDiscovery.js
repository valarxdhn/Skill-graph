import { SKILL_CATEGORY_LABELS } from "./skillCatalog.js";
import { generateAdaptiveRecommendations } from "./teaching/learningState.js";

export const DOMAIN_METADATA = {
  "programming-basics": {
    description: "Variables, control flow, functions, recursion, and object-oriented foundations.",
    subjectId: "dsa",
  },
  dsa: {
    description: "Core data structures, searching, sorting, and algorithmic complexity.",
    subjectId: "dsa",
  },
  languages: {
    description: "Programming languages used across systems, scripting, and application engineering.",
    subjectId: "web-development",
  },
  web: {
    description: "Frontend markup, styling, React, Next.js, Node.js, and REST APIs.",
    subjectId: "web-development",
  },
  database: {
    description: "Relational modeling, SQL querying, PostgreSQL, and document databases.",
    subjectId: "web-development",
  },
  "ai-ml": {
    description: "Data analysis, machine learning foundations, visualization, and LLM APIs.",
    subjectId: "ai",
  },
  tools: {
    description: "Version control, Linux workflows, and automated software testing.",
    subjectId: "software-engineering",
  },
  "cs-fundamentals": {
    description: "Operating systems, computer networks, and scalable system design.",
    subjectId: "os",
  },
};

export function buildExploreDomainCards(skills = []) {
  return Object.entries(SKILL_CATEGORY_LABELS).map(([categoryId, label]) => {
    const items = skills.filter((s) => s.category === categoryId);
    const meta = DOMAIN_METADATA[categoryId] || {
      description: `Core concepts in ${label}.`,
      subjectId: "web-development",
    };
    return {
      id: categoryId,
      name: label,
      description: meta.description,
      subjectId: meta.subjectId,
      conceptCount: items.length,
      sampleTopics: items.slice(0, 4).map((s) => s.name),
    };
  });
}

export function computeConceptLearningStatus(skill, studentSkillMap, studentModel) {
  const record = studentSkillMap?.get?.(skill.id) || null;
  const modelTopic = studentModel?.topics?.[skill.name.toLocaleLowerCase()] || null;

  if (record?.status === "verified") {
    return { key: "demonstrated", label: "Demonstrated", badgeStatus: "verified" };
  }
  if (record?.status === "needs-work" || modelTopic?.masteryState === "struggling") {
    return { key: "needs-revision", label: "Needs revision", badgeStatus: "needs-work" };
  }
  if (record?.status === "claimed" || modelTopic) {
    return { key: "learning", label: "Learning", badgeStatus: "claimed" };
  }
  return { key: "not-started", label: "Not started", badgeStatus: "missing" };
}

export function getConceptRelationships(skill, allSkills = []) {
  if (!skill) return { prerequisites: [], unlocks: [], related: [] };
  const byId = new Map(allSkills.map((s) => [s.id, s]));
  const prereqSet = new Set(skill.prerequisites || []);

  const prerequisites = (skill.prerequisites || [])
    .map((id) => byId.get(id))
    .filter(Boolean);

  const unlocks = allSkills.filter((s) => (s.prerequisites || []).includes(skill.id));

  const related = allSkills
    .filter((s) => s.category === skill.category && s.id !== skill.id && !prereqSet.has(s.id))
    .slice(0, 4);

  return { prerequisites, unlocks, related };
}

export function getExploreSuggestions(query, skills = [], curricula = [], limit = 8) {
  const q = String(query || "").trim().toLocaleLowerCase();
  if (!q) return [];

  const results = [];
  const seen = new Set();

  for (const skill of skills) {
    const matches =
      skill.name.toLocaleLowerCase().includes(q) ||
      skill.id.toLocaleLowerCase().includes(q) ||
      (skill.aliases || []).some((a) => a.toLocaleLowerCase().includes(q));
    if (!matches) continue;

    const key = skill.name.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    results.push({
      id: `skill-${skill.id}`,
      topicName: skill.name,
      kind: "catalogue",
      subtitle: SKILL_CATEGORY_LABELS[skill.category] || skill.category,
      skillId: skill.id,
      subjectId: DOMAIN_METADATA[skill.category]?.subjectId || "web-development",
    });
    if (results.length >= limit) return results;
  }

  for (const curriculum of curricula) {
    for (const course of curriculum.courses || []) {
      for (const mod of course.modules || []) {
        for (const topic of mod.topics || []) {
          const matches =
            topic.title.toLocaleLowerCase().includes(q) ||
            (topic.subtopics || []).some((sub) => sub.toLocaleLowerCase().includes(q));
          if (!matches) continue;

          const key = topic.title.toLocaleLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);

          results.push({
            id: `curr-${course.code}-${topic.title}`,
            topicName: topic.title,
            kind: "curriculum",
            subtitle: `${course.code} · ${course.title}`,
            subjectId: topic.tutorSubject || "dsa",
          });
          if (results.length >= limit) return results;
        }
      }
    }
  }

  return results;
}

export function filterExploreConcepts(
  skills = [],
  {
    query = "",
    category = "all",
    statusFilter = "all",
    assessOnly = false,
    studentSkillMap = new Map(),
    studentModel = null,
  } = {}
) {
  const q = String(query || "").trim().toLocaleLowerCase();
  return skills.filter((skill) => {
    if (assessOnly && !skill.quizzable) return false;
    if (category !== "all" && skill.category !== category) return false;

    const status = computeConceptLearningStatus(skill, studentSkillMap, studentModel);
    if (statusFilter !== "all" && status.key !== statusFilter) return false;

    if (!q) return true;
    return (
      skill.name.toLocaleLowerCase().includes(q) ||
      skill.id.toLocaleLowerCase().includes(q) ||
      (skill.aliases || []).some((a) => a.toLocaleLowerCase().includes(q))
    );
  });
}

export function buildExploreRecommendations({
  skills = [],
  studentSkills = [],
  assessments = [],
  studentModel = null,
  gapAnalysis = null,
} = {}) {
  const recs = [];
  const seen = new Set();
  const byName = new Map(skills.map((s) => [s.name.toLocaleLowerCase(), s]));
  const byId = new Map(skills.map((s) => [s.id, s]));

  const adaptive = generateAdaptiveRecommendations({ studentModel, gapAnalysis });
  for (const item of adaptive) {
    const key = String(item.topic || "").toLocaleLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const matchedSkill = byName.get(key) || byId.get(key) || null;
    recs.push({
      topic: matchedSkill?.name || item.topic,
      skillId: matchedSkill?.id || null,
      subjectId: matchedSkill
        ? DOMAIN_METADATA[matchedSkill.category]?.subjectId || "web-development"
        : "web-development",
      category:
        item.type === "revision"
          ? "Revise a difficult concept"
          : item.type === "gap"
            ? "Prepare for career goal"
            : "Continue learning",
      reason: item.reason,
      quizzable: Boolean(matchedSkill?.quizzable),
    });
  }

  for (const record of studentSkills) {
    if (record.status !== "needs-work") continue;
    const skill = byId.get(record.skillId);
    if (!skill) continue;
    const key = skill.name.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    recs.push({
      topic: skill.name,
      skillId: skill.id,
      subjectId: DOMAIN_METADATA[skill.category]?.subjectId || "web-development",
      category: "Revise a difficult concept",
      reason: `Marked as needing work in your skill profile.`,
      quizzable: Boolean(skill.quizzable),
    });
  }

  for (const attempt of assessments) {
    if (attempt.scorePercent >= 70) continue;
    const skill = byId.get(attempt.skillId);
    if (!skill) continue;
    const key = skill.name.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    recs.push({
      topic: skill.name,
      skillId: skill.id,
      subjectId: DOMAIN_METADATA[skill.category]?.subjectId || "web-development",
      category: "Prepare for an assessment",
      reason: `Recommended because your recent assessment scored ${attempt.scorePercent}%.`,
      quizzable: Boolean(skill.quizzable),
    });
  }

  return recs.slice(0, 6);
}

export function getRecentlyExploredConcepts(sessions = [], limit = 6) {
  if (!Array.isArray(sessions) || sessions.length === 0) return [];
  const sorted = [...sessions].sort(
    (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  );
  const seen = new Set();
  const deduped = [];

  for (const session of sorted) {
    const key = String(session.topic || session.title || "").trim().toLocaleLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push({
      sessionId: session.id,
      topic: session.topic || session.title,
      subject: session.subject,
      level: session.level || "beginner",
      updatedAt: session.updatedAt,
      hasLesson: Boolean(session.lesson),
    });
    if (deduped.length >= limit) break;
  }

  return deduped;
}

export function getAssessmentStats(skillId, assessments = []) {
  const matching = (Array.isArray(assessments) ? assessments : [])
    .filter((a) => a.skillId === skillId)
    .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime());

  return {
    attemptCount: matching.length,
    latestScore: matching[0]?.scorePercent ?? null,
    latestAt: matching[0]?.completedAt || null,
  };
}
