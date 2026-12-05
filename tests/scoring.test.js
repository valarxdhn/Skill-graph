import { describe, expect, it } from "vitest";
import {
  LEVEL_VALUE,
  MIN_QUESTIONS,
  PASS_PERCENT,
  UNVERIFIED_FACTOR,
  buildImprovementEvent,
  computeCareerReadiness,
  computeQuizPercent,
  getConfidenceLabel,
  getSkillStats,
} from "../src/lib/scoring.js";

describe("scoring", () => {
  it("computes quiz percentage safely across normal, zero, and out-of-bounds inputs", () => {
    expect(computeQuizPercent(4, 5)).toBe(80);
    expect(computeQuizPercent(5, 7)).toBe(71);
    expect(computeQuizPercent(0, 0)).toBe(0);
    expect(computeQuizPercent(-2, 5)).toBe(0);
    expect(computeQuizPercent(10, 5)).toBe(100);
    expect(computeQuizPercent(NaN, 5)).toBe(0);
  });

  it("returns expected confidence labels and never returns high", () => {
    expect(getConfidenceLabel(0)).toBe("Not enough questions");
    expect(getConfidenceLabel(4)).toBe("Not enough questions");
    expect(getConfidenceLabel(5)).toBe("Low confidence");
    expect(getConfidenceLabel(9)).toBe("Low confidence");
    expect(getConfidenceLabel(10)).toBe("Medium confidence");
    expect(getConfidenceLabel(25)).toBe("Medium confidence");
  });

  it("evaluates missing, claimed, verified, and needs-work statuses", () => {
    expect(getSkillStats("sql", [], [])).toEqual({
      status: "missing",
      score: 0,
      latestPercent: null,
      bestPercent: null,
      latestAttempt: null,
    });

    const claimed = getSkillStats(
      "sql",
      [{ skillId: "sql", level: "intermediate", source: "manual", addedAt: "2026-01-01T00:00:00Z" }],
      []
    );
    expect(claimed.status).toBe("claimed");
    expect(claimed.score).toBe(LEVEL_VALUE.intermediate * UNVERIFIED_FACTOR);

    // Attempt with fewer than MIN_QUESTIONS does not verify the skill
    const tooShort = getSkillStats(
      "sql",
      [{ skillId: "sql", level: "beginner", source: "manual", addedAt: "2026-01-01T00:00:00Z" }],
      [
        {
          id: "a1",
          skillId: "sql",
          takenAt: "2026-01-02T00:00:00Z",
          questionIds: ["q1", "q2", "q3", "q4"],
          correct: 4,
          total: MIN_QUESTIONS - 1,
          percent: 100,
          misconceptions: [],
        },
      ]
    );
    expect(tooShort.status).toBe("claimed");

    // Passing attempt without userSkill still counts as verified
    const unaddedPass = getSkillStats("sql", [], [
      {
        id: "a2",
        skillId: "sql",
        takenAt: "2026-01-03T00:00:00Z",
        questionIds: ["q1", "q2", "q3", "q4", "q5"],
        correct: 4,
        total: 5,
        percent: 80,
        misconceptions: [],
      },
    ]);
    expect(unaddedPass.status).toBe("verified");
    expect(unaddedPass.score).toBe(80);
  });

  it("uses latest valid attempt for status even when a retake lowers the score", () => {
    const attempts = [
      {
        id: "a1",
        skillId: "loops",
        takenAt: "2026-01-01T10:00:00Z",
        questionIds: ["q1", "q2", "q3", "q4", "q5"],
        correct: 5,
        total: 5,
        percent: 100,
        misconceptions: [],
      },
      {
        id: "a2",
        skillId: "loops",
        takenAt: "2026-01-02T10:00:00Z",
        questionIds: ["q1", "q2", "q3", "q4", "q5"],
        correct: 3,
        total: 5,
        percent: 60,
        misconceptions: ["off-by-one"],
      },
    ];

    const stats = getSkillStats("loops", [], attempts);
    expect(stats.status).toBe("needs-work");
    expect(stats.score).toBe(60);
    expect(stats.latestPercent).toBe(60);
    expect(stats.bestPercent).toBe(100);
    expect(PASS_PERCENT).toBe(70);
  });

  it("builds improvement events only when a prior valid attempt exists", () => {
    const first = {
      id: "a1",
      skillId: "arrays",
      takenAt: "2026-01-01T00:00:00Z",
      questionIds: ["q1", "q2", "q3", "q4", "q5"],
      correct: 2,
      total: 5,
      percent: 40,
      misconceptions: [],
    };
    const second = {
      id: "a2",
      skillId: "arrays",
      takenAt: "2026-01-02T00:00:00Z",
      questionIds: ["q1", "q2", "q3", "q4", "q5"],
      correct: 4,
      total: 5,
      percent: 80,
      misconceptions: [],
    };

    expect(buildImprovementEvent("arrays", first, [])).toBeNull();
    expect(buildImprovementEvent("arrays", second, [first])).toEqual({
      skillId: "arrays",
      before: 40,
      after: 80,
      at: "2026-01-02T00:00:00Z",
    });
  });

  it("handles empty or invalid readiness inputs", () => {
    expect(computeCareerReadiness([], [], [])).toBe(0);
    expect(computeCareerReadiness(null, null, null)).toBe(0);
  });
});
