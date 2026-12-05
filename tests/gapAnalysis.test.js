import { describe, expect, it } from "vitest";
import { analyzeSkillGap } from "../src/lib/gapAnalysis.js";

describe("gapAnalysis", () => {
  const sampleCareer = {
    id: "test-career",
    name: "Test Career",
    description: "Test",
    required: [
      { skill: "javascript", weight: 0.9 },
      { skill: "sql", weight: 0.6 },
      { skill: "react", weight: 0.8 },
      { skill: "git", weight: 0.5 },
    ],
    source: "assumption",
    reviewed: false,
  };

  it("handles empty or missing career gracefully", () => {
    expect(analyzeSkillGap(null, [], [])).toEqual({
      items: [],
      readiness: 0,
      counts: { have: 0, partial: 0, missing: 0 },
    });
    expect(analyzeSkillGap({ required: [] }, [], [])).toEqual({
      items: [],
      readiness: 0,
      counts: { have: 0, partial: 0, missing: 0 },
    });
  });

  it("matches hand-calculated readiness and sorting for profile 1", () => {
    // javascript (0.9): verified 80% -> 0.9 * 80 = 72
    // react (0.8): claimed intermediate (65 * 0.5 = 32.5) -> 0.8 * 32.5 = 26
    // sql (0.6): needs-work 40% -> 0.6 * 40 = 24
    // git (0.5): missing 0 -> 0
    // Total weight = 0.9 + 0.8 + 0.6 + 0.5 = 2.8
    // Readiness = round((72 + 26 + 24 + 0) / 2.8) = round(122 / 2.8) = round(43.571) = 44
    const userSkills = [
      { skillId: "react", level: "intermediate", source: "manual", addedAt: "2026-01-01T00:00:00Z" },
    ];
    const attempts = [
      {
        id: "a1",
        skillId: "javascript",
        takenAt: "2026-01-01T00:00:00Z",
        questionIds: ["1", "2", "3", "4", "5"],
        correct: 4,
        total: 5,
        percent: 80,
        misconceptions: [],
      },
      {
        id: "a2",
        skillId: "sql",
        takenAt: "2026-01-01T00:00:00Z",
        questionIds: ["1", "2", "3", "4", "5"],
        correct: 2,
        total: 5,
        percent: 40,
        misconceptions: ["joins"],
      },
    ];

    const result = analyzeSkillGap(sampleCareer, userSkills, attempts);
    expect(result.readiness).toBe(44);
    expect(result.counts).toEqual({ have: 1, partial: 2, missing: 1 });
    // Sorted: missing (git) -> partial by weight desc (react 0.8, sql 0.6) -> have (javascript)
    expect(result.items.map((i) => i.skillId)).toEqual(["git", "react", "sql", "javascript"]);
  });

  it("matches hand-calculated readiness for profile 2 (all claimed advanced)", () => {
    // Every skill claimed advanced => score = 85 * 0.5 = 42.5 => readiness = round(42.5) = 43
    const userSkills = sampleCareer.required.map((r) => ({
      skillId: r.skill,
      level: "advanced",
      source: "resume",
      addedAt: "2026-01-01T00:00:00Z",
    }));

    const result = analyzeSkillGap(sampleCareer, userSkills, []);
    expect(result.readiness).toBe(43);
    expect(result.counts).toEqual({ have: 0, partial: 4, missing: 0 });
  });

  it("deduplicates duplicate required skills in career", () => {
    const dupCareer = {
      ...sampleCareer,
      required: [
        { skill: "sql", weight: 0.8 },
        { skill: "sql", weight: 0.5 },
      ],
    };
    const result = analyzeSkillGap(dupCareer, [], []);
    expect(result.items).toHaveLength(1);
    expect(result.counts.missing).toBe(1);
  });
});
