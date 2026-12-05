import { computeCareerReadiness, getSkillStats } from "./scoring.js";

const CATEGORY_ORDER = {
  missing: 0,
  partial: 1,
  have: 2,
};

/**
 * Compute deterministic skill gap analysis for a target career.
 * Pure function with no I/O.
 *
 * @param {import("./types.js").Career | null | undefined} career
 * @param {import("./types.js").ScoringSkill[]} [userSkills]
 * @param {import("./types.js").Attempt[]} [attempts]
 */
export function analyzeSkillGap(career, userSkills = [], attempts = []) {
  if (!career || !Array.isArray(career.required) || career.required.length === 0) {
    return {
      items: [],
      readiness: 0,
      counts: { have: 0, partial: 0, missing: 0 },
    };
  }

  // Deduplicate required skills in case of duplicate entries in career data.
  const uniqueRequired = [];
  const seen = new Set();
  for (const req of career.required) {
    if (!req || !req.skill || seen.has(req.skill)) continue;
    seen.add(req.skill);
    uniqueRequired.push(req);
  }

  const counts = { have: 0, partial: 0, missing: 0 };

  const items = uniqueRequired.map((req) => {
    const { status, score } = getSkillStats(req.skill, userSkills, attempts);
    let category = "missing";
    if (status === "verified") {
      category = "have";
    } else if (status === "claimed" || status === "needs-work") {
      category = "partial";
    }
    counts[category] += 1;

    return {
      skillId: req.skill,
      weight: req.weight,
      status,
      score,
      category,
    };
  });

  items.sort((a, b) => {
    const catDiff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
    if (catDiff !== 0) return catDiff;
    const weightDiff = b.weight - a.weight;
    if (weightDiff !== 0) return weightDiff;
    return a.skillId.localeCompare(b.skillId);
  });

  const readiness = computeCareerReadiness(uniqueRequired, userSkills, attempts);

  return { items, readiness, counts };
}
