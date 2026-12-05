import { detectRepeatedMisconceptions } from "./misconceptionDetector.js";

/**
 * Deterministic evaluator for objective checks (numerical, multiple-choice, expected output).
 * Keeps objective correctness separate from AI semantic evaluation.
 */
export function evaluateDeterministicChecks(checks = []) {
  if (!Array.isArray(checks) || checks.length === 0) {
    return {
      hasChecks: false,
      total: 0,
      passed: 0,
      score: null,
      allPassed: true,
      details: [],
    };
  }

  const details = checks.map((check) => {
    const kind = check?.kind || "exact";
    let passed = false;
    if (kind === "number") {
      const actual = Number(check.actual);
      const expected = Number(check.expected);
      const tolerance = Number.isFinite(check.tolerance) ? check.tolerance : 1e-6;
      passed = Number.isFinite(actual) && Number.isFinite(expected) && Math.abs(actual - expected) <= tolerance;
    } else if (kind === "mcq") {
      passed = Number(check.actual) === Number(check.expected);
    } else {
      passed = String(check.actual ?? "").trim() === String(check.expected ?? "").trim();
    }
    return {
      id: check.id || "check",
      kind,
      passed,
    };
  });

  const passedCount = details.filter((d) => d.passed).length;
  const score = Math.round((passedCount / details.length) * 100);
  return {
    hasChecks: true,
    total: details.length,
    passed: passedCount,
    score,
    allPassed: passedCount === details.length,
    details,
  };
}

/**
 * Derive an evidence-based advancement decision without relying solely on a rigid 80% cutoff.
 */
export function decideAdvancement({
  semanticEval,
  deterministicEval = { hasChecks: false, allPassed: true, score: null },
  priorHistory = [],
  currentLevel = "beginner",
}) {
  const levels = ["beginner", "intermediate", "advanced"];
  const currentIndex = Math.max(0, levels.indexOf(currentLevel));
  const understanding = semanticEval?.understanding || (
    semanticEval?.masteryScore >= 85
      ? "mastered"
      : semanticEval?.masteryScore >= 70
        ? "solid"
        : semanticEval?.masteryScore >= 40
          ? "partial"
          : "none"
  );

  const repeatedMisconceptions = detectRepeatedMisconceptions(
    priorHistory,
    semanticEval?.misconceptions || []
  );

  const positivePriorCount = priorHistory.filter((item) => (item?.masteryScore || 0) >= 70).length;
  const deterministicOk = !deterministicEval.hasChecks || deterministicEval.allPassed;
  const hasMisconceptions = (semanticEval?.misconceptions || []).length > 0;
  const hasRepeated = repeatedMisconceptions.length > 0;

  let recommendedAction = "practice_more";
  let canAdvance = false;

  if (hasRepeated) {
    recommendedAction = "prerequisite_review";
  } else if (!deterministicOk) {
    recommendedAction = "practice_more";
  } else if (understanding === "none") {
    recommendedAction = "alternative_explanation";
  } else if (understanding === "partial" || hasMisconceptions) {
    recommendedAction = "alternative_explanation";
  } else if (
    (understanding === "solid" || understanding === "mastered") &&
    deterministicOk &&
    !hasRepeated &&
    !hasMisconceptions &&
    (positivePriorCount >= 1 ||
      deterministicEval.hasChecks ||
      understanding === "mastered" ||
      (semanticEval?.masteryScore ?? 0) >= 80)
  ) {
    canAdvance = true;
    recommendedAction = "advance";
  } else {
    recommendedAction = "practice_more";
  }

  const nextLevel = canAdvance
    ? levels[Math.min(levels.length - 1, currentIndex + 1)]
    : currentLevel;

  return {
    understanding,
    canAdvance,
    recommendedAction,
    nextLevel,
    repeatedMisconceptions,
    deterministicPassed: deterministicOk,
    evidenceSummary: {
      semanticUnderstanding: understanding,
      deterministicChecks: deterministicEval.hasChecks
        ? `${deterministicEval.passed}/${deterministicEval.total}`
        : "none",
      priorPositiveAttempts: positivePriorCount,
      repeatedMisconceptionCount: repeatedMisconceptions.length,
    },
  };
}
