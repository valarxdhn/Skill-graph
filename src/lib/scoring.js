export const PASS_PERCENT = 70;
export const MIN_QUESTIONS = 5;
export const LEVEL_VALUE = {
  beginner: 40,
  intermediate: 65,
  advanced: 85,
};
export const UNVERIFIED_FACTOR = 0.5;

/**
 * Compute whole-number quiz percentage in [0, 100].
 * @param {number} correct
 * @param {number} total
 * @returns {number}
 */
export function computeQuizPercent(correct, total) {
  if (!Number.isFinite(correct) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const safeCorrect = Math.max(0, Math.min(correct, total));
  return Math.round((100 * safeCorrect) / total);
}

/**
 * Return confidence label based on question count. Never returns "high".
 * @param {number} total
 * @returns {string}
 */
export function getConfidenceLabel(total) {
  if (!Number.isFinite(total) || total < MIN_QUESTIONS) {
    return "Not enough questions";
  }
  if (total < 10) {
    return "Low confidence";
  }
  return "Medium confidence";
}

/**
 * Find the latest valid attempt (total >= MIN_QUESTIONS) for a skill.
 * @param {string} skillId
 * @param {import("./types.js").Attempt[]} [attempts]
 * @returns {import("./types.js").Attempt | null}
 */
export function getLatestValidAttempt(skillId, attempts = []) {
  if (!skillId || !Array.isArray(attempts)) return null;

  const valid = attempts.filter(
    (a) => a && a.skillId === skillId && Number(a.total) >= MIN_QUESTIONS
  );
  if (valid.length === 0) return null;

  // Sort by timestamp ascending; preserve original order on ties so last wins.
  let latest = valid[0];
  let latestTime = Date.parse(latest.takenAt || "") || 0;

  for (let i = 1; i < valid.length; i++) {
    const current = valid[i];
    const currentTime = Date.parse(current.takenAt || "") || 0;
    if (currentTime >= latestTime) {
      latest = current;
      latestTime = currentTime;
    }
  }
  return latest;
}

/**
 * Derive status, score, latestPercent, and bestPercent for a skill.
 * Latest valid attempt wins for status and score; unverified claimed skills
 * are discounted by UNVERIFIED_FACTOR.
 *
 * @param {string} skillId
 * @param {import("./types.js").ScoringSkill[]} [userSkills]
 * @param {import("./types.js").Attempt[]} [attempts]
 */
export function getSkillStats(skillId, userSkills = [], attempts = []) {
  const safeUserSkills = Array.isArray(userSkills) ? userSkills : [];
  const safeAttempts = Array.isArray(attempts) ? attempts : [];

  const userSkill = safeUserSkills.find((s) => s && s.skillId === skillId) || null;
  const validAttempts = safeAttempts.filter(
    (a) => a && a.skillId === skillId && Number(a.total) >= MIN_QUESTIONS
  );
  const latestAttempt = getLatestValidAttempt(skillId, safeAttempts);

  const bestPercent =
    validAttempts.length > 0
      ? Math.max(...validAttempts.map((a) => Number(a.percent) || 0))
      : null;

  if (latestAttempt) {
    const latestPercent = Number(latestAttempt.percent) || 0;
    return {
      status: latestPercent >= PASS_PERCENT ? "verified" : "needs-work",
      score: latestPercent,
      latestPercent,
      bestPercent,
      latestAttempt,
    };
  }

  if (userSkill) {
    const baseValue = LEVEL_VALUE[userSkill.level] ?? LEVEL_VALUE.beginner;
    return {
      status: "claimed",
      score: baseValue * UNVERIFIED_FACTOR,
      latestPercent: null,
      bestPercent: null,
      latestAttempt: null,
    };
  }

  return {
    status: "missing",
    score: 0,
    latestPercent: null,
    bestPercent: null,
    latestAttempt: null,
  };
}

/**
 * Compute weighted career technical readiness percentage (0..100).
 * @param {import("./types.js").CareerRequirement[]} requiredSkills
 * @param {import("./types.js").ScoringSkill[]} [userSkills]
 * @param {import("./types.js").Attempt[]} [attempts]
 * @returns {number}
 */
export function computeCareerReadiness(
  requiredSkills = [],
  userSkills = [],
  attempts = []
) {
  if (!Array.isArray(requiredSkills) || requiredSkills.length === 0) {
    return 0;
  }

  let weightedSum = 0;
  let totalWeight = 0;

  for (const req of requiredSkills) {
    if (!req || !req.skill || !(req.weight > 0)) continue;
    const { score } = getSkillStats(req.skill, userSkills, attempts);
    weightedSum += req.weight * score;
    totalWeight += req.weight;
  }

  if (totalWeight <= 0) return 0;
  return Math.round(weightedSum / totalWeight);
}

/**
 * Create an ImprovementEvent if a new valid attempt follows an earlier valid attempt.
 * @param {string} skillId
 * @param {import("./types.js").Attempt} newAttempt
 * @param {import("./types.js").Attempt[]} [previousAttempts]
 * @returns {import("./types.js").ImprovementEvent | null}
 */
export function buildImprovementEvent(
  skillId,
  newAttempt,
  previousAttempts = []
) {
  if (!newAttempt || Number(newAttempt.total) < MIN_QUESTIONS) {
    return null;
  }
  const previousLatest = getLatestValidAttempt(skillId, previousAttempts);
  if (!previousLatest) {
    return null;
  }
  return {
    skillId,
    before: Number(previousLatest.percent) || 0,
    after: Number(newAttempt.percent) || 0,
    at: newAttempt.takenAt || new Date().toISOString(),
  };
}
