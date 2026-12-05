import { detectRepeatedMisconceptions, normalizeMisconception } from "./misconceptionDetector.js";

export const MASTERY_STATES = [
  "Not Started",
  "Introduced",
  "Learning",
  "Practicing",
  "Improving",
  "Mastered",
];

function normalizeKey(topic) {
  return String(topic || "").toLocaleLowerCase().trim();
}

export function createEmptyStudentModel() {
  return {
    topics: {},
    updatedAt: null,
  };
}

export function computeMasteryState(record) {
  if (!record || (record.exposureCount === 0 && record.attempts === 0)) {
    return "Not Started";
  }
  const hasRepeated = (record.repeatedMisconceptions || []).some((m) => m.occurrences >= 2);
  const solidEvidence = (record.masteryEvidence || []).filter(
    (ev) => ev.understanding === "solid" || ev.understanding === "mastered"
  ).length;
  const latestScore = record.assessmentScores?.at(-1);

  if (
    solidEvidence >= 2 &&
    !hasRepeated &&
    (latestScore === undefined || latestScore >= 70) &&
    record.attempts >= 2
  ) {
    return "Mastered";
  }
  if (solidEvidence >= 1 && record.attempts >= 2) {
    return "Improving";
  }
  if (record.attempts >= 1) {
    return "Practicing";
  }
  if (record.lessonsCompleted >= 1) {
    return "Learning";
  }
  return "Introduced";
}

export function recordTopicExposure(model, { topic, skillId = null, at = new Date().toISOString() }) {
  const key = normalizeKey(topic);
  if (!key) return model;
  const current = model?.topics?.[key] || createTopicRecord(topic, skillId);
  const updated = {
    ...current,
    exposureCount: current.exposureCount + 1,
    lessonsOpened: current.lessonsOpened + 1,
    lastActivityAt: at,
  };
  updated.masteryState = computeMasteryState(updated);
  return {
    topics: { ...(model?.topics || {}), [key]: updated },
    updatedAt: at,
  };
}

export function recordLearningAttempt(
  model,
  {
    topic,
    skillId = null,
    masteryScore = 0,
    understanding = "partial",
    misconceptions = [],
    problemSolvingScore = null,
    lessonCompleted = false,
    evidenceNote = "",
    at = new Date().toISOString(),
  }
) {
  const key = normalizeKey(topic);
  if (!key) return model;
  const current = model?.topics?.[key] || createTopicRecord(topic, skillId);

  const historyForDetector = [{ misconceptions: current.misconceptionLog || [] }];
  const repeated = detectRepeatedMisconceptions(historyForDetector, misconceptions);
  const misconceptionLog = [
    ...(current.misconceptionLog || []),
    ...misconceptions.map((m) => normalizeMisconception(m)).filter(Boolean),
  ].slice(-30);

  const masteryEvidence = [
    ...(current.masteryEvidence || []),
    {
      at,
      understanding,
      score: masteryScore,
      note: evidenceNote || `Evaluated as ${understanding} (${masteryScore}%)`,
    },
  ].slice(-20);

  const updated = {
    ...current,
    skillId: current.skillId || skillId,
    exposureCount: Math.max(1, current.exposureCount),
    lessonsCompleted: current.lessonsCompleted + (lessonCompleted ? 1 : 0),
    attempts: current.attempts + 1,
    revisionCount: current.revisionCount + (current.attempts > 0 ? 1 : 0),
    assessmentScores: [...(current.assessmentScores || []), masteryScore].slice(-20),
    understandingLevels: [...(current.understandingLevels || []), understanding].slice(-20),
    problemSolvingScores:
      problemSolvingScore !== null
        ? [...(current.problemSolvingScores || []), problemSolvingScore].slice(-20)
        : current.problemSolvingScores || [],
    misconceptionLog,
    repeatedMisconceptions: repeated,
    masteryEvidence,
    lastActivityAt: at,
  };
  updated.masteryState = computeMasteryState(updated);

  return {
    topics: { ...(model?.topics || {}), [key]: updated },
    updatedAt: at,
  };
}

function createTopicRecord(topic, skillId = null) {
  return {
    topic,
    skillId,
    exposureCount: 0,
    lessonsOpened: 0,
    lessonsCompleted: 0,
    attempts: 0,
    revisionCount: 0,
    assessmentScores: [],
    understandingLevels: [],
    problemSolvingScores: [],
    misconceptionLog: [],
    repeatedMisconceptions: [],
    masteryEvidence: [],
    masteryState: "Not Started",
    lastActivityAt: null,
  };
}

/**
 * Generate adaptive recommendations connecting Student Model evidence with gap analysis.
 */
export function generateAdaptiveRecommendations({ studentModel, gapAnalysis = null }) {
  const recommendations = [];
  const topics = Object.values(studentModel?.topics || {});

  for (const topicRecord of topics) {
    if (topicRecord.repeatedMisconceptions?.length > 0) {
      recommendations.push({
        type: "misconception-review",
        topic: topicRecord.topic,
        skillId: topicRecord.skillId,
        priority: 1,
        reason: `Repeated misconception detected: ${topicRecord.repeatedMisconceptions[0].label}`,
        action: `Review ${topicRecord.topic} fundamentals and practice with step-by-step tracing.`,
      });
    } else if (
      topicRecord.masteryState === "Practicing" ||
      topicRecord.masteryState === "Introduced" ||
      topicRecord.masteryState === "Learning"
    ) {
      recommendations.push({
        type: "continue-practice",
        topic: topicRecord.topic,
        skillId: topicRecord.skillId,
        priority: 2,
        reason: `Current mastery state is ${topicRecord.masteryState}.`,
        action: `Complete a guided check or exercise in ${topicRecord.topic} to build mastery evidence.`,
      });
    }
  }

  if (Array.isArray(gapAnalysis?.prioritySkills) && gapAnalysis.prioritySkills.length > 0) {
    for (const item of gapAnalysis.prioritySkills.slice(0, 5)) {
      const skillId = typeof item === "string" ? item : item?.skillId;
      if (!skillId) continue;
      const alreadyListed = recommendations.some((r) => r.skillId === skillId);
      if (!alreadyListed) {
        recommendations.push({
          type: "career-gap",
          topic: skillId,
          skillId,
          priority: 3,
          reason: "Required by your target career and prerequisite order.",
          action: `Learn or assess ${skillId} next.`,
        });
      }
    }
  }

  return recommendations.sort((a, b) => a.priority - b.priority);
}
