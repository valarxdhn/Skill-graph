import { describe, expect, it } from "vitest";
import careers from "../src/data/careers.json" with { type: "json" };
import skills from "../src/data/skills.json" with { type: "json" };
import {
  analyzeStudentCareerGap,
  getStudentSkillAnalysis,
  levelForSelfRating,
} from "../src/lib/studentSkillAnalysis.js";

function attempt(skillId, percent, id = skillId) {
  return {
    id,
    skillId,
    takenAt: "2026-01-02T00:00:00.000Z",
    questionIds: ["q1", "q2", "q3", "q4", "q5"],
    correct: Math.round(percent / 20),
    total: 5,
    percent,
    misconceptions: [],
  };
}

describe("student skill analysis adapter", () => {
  it("maps the five self-rating anchors to the existing three scoring levels", () => {
    expect([1, 2, 3, 4, 5].map(levelForSelfRating)).toEqual([
      "beginner",
      "beginner",
      "intermediate",
      "advanced",
      "advanced",
    ]);
    expect(() => levelForSelfRating(0)).toThrow(RangeError);
  });

  it("keeps claims and self-reported needs-work separate from assessment verification", () => {
    const studentSkills = [
      { skillId: "javascript", status: "claimed", selfRating: 5 },
      { skillId: "react", status: "needs-work", selfRating: 3 },
      { skillId: "sql", status: "verified", selfRating: 4 },
    ];
    const attempts = [attempt("sql", 80)];

    expect(getStudentSkillAnalysis("javascript", studentSkills, attempts)).toMatchObject({
      status: "claimed",
      source: "self-reported",
      score: 42.5,
    });
    expect(getStudentSkillAnalysis("react", studentSkills, attempts)).toMatchObject({
      status: "needs-work",
      selfReportedNeedsWork: true,
    });
    expect(getStudentSkillAnalysis("sql", studentSkills, attempts)).toMatchObject({
      status: "verified",
      source: "assessment",
    });
    expect(getStudentSkillAnalysis("sql", studentSkills, [])).toMatchObject({
      status: "claimed",
      source: "self-reported",
    });
  });

  it("uses career weights and existing assessment rules for readiness and classifications", () => {
    const career = {
      id: "fixture-career",
      name: "Fixture Career",
      required: [
        { skill: "javascript", weight: 0.9 },
        { skill: "sql", weight: 0.1 },
      ],
    };
    const result = analyzeStudentCareerGap(
      career,
      [{ skillId: "javascript", status: "claimed", selfRating: 5 }],
      [attempt("sql", 100)],
      skills
    );

    expect(result.readiness).toBe(48);
    expect(result.counts).toEqual({
      strong: 1,
      developing: 0,
      missing: 0,
      unverified: 1,
    });
    expect(result.items.find((item) => item.skillId === "sql").category).toBe("strong");
    expect(result.items.find((item) => item.skillId === "javascript").category).toBe(
      "unverified"
    );
  });

  it("handles all-missing and fully assessed career requirements", () => {
    const career = {
      id: "fixture-career",
      name: "Fixture Career",
      required: [
        { skill: "javascript", weight: 0.8 },
        { skill: "sql", weight: 0.2 },
      ],
    };

    const missing = analyzeStudentCareerGap(career, [], [], skills);
    expect(missing.readiness).toBe(0);
    expect(missing.counts).toEqual({
      strong: 0,
      developing: 0,
      missing: 2,
      unverified: 0,
    });

    const assessed = analyzeStudentCareerGap(
      career,
      [
        { skillId: "javascript", status: "verified", selfRating: 3 },
        { skillId: "sql", status: "verified", selfRating: 2 },
      ],
      [attempt("javascript", 100), attempt("sql", 80)],
      skills
    );
    expect(assessed.readiness).toBe(96);
    expect(assessed.counts).toEqual({
      strong: 2,
      developing: 0,
      missing: 0,
      unverified: 0,
    });
    expect(assessed.prioritySkills).toEqual([]);
  });

  it("classifies missing, developing, and verified skills from the latest valid attempts", () => {
    const career = {
      id: "fixture-career",
      name: "Fixture Career",
      required: [
        { skill: "javascript", weight: 1 },
        { skill: "sql", weight: 1 },
        { skill: "react", weight: 1 },
      ],
    };
    const result = analyzeStudentCareerGap(
      career,
      [
        { skillId: "javascript", status: "claimed", selfRating: 3 },
        { skillId: "sql", status: "claimed", selfRating: 3 },
      ],
      [attempt("javascript", 80), attempt("sql", 60)],
      skills
    );

    expect(result.counts).toEqual({
      strong: 1,
      developing: 1,
      missing: 1,
      unverified: 0,
    });
    expect(result.readiness).toBe(47);
  });

  it("puts unverified prerequisites before their dependent career skills", () => {
    const career = {
      id: "fixture-career",
      name: "Fixture Career",
      required: [{ skill: "binary-search", weight: 0.9 }],
    };
    const result = analyzeStudentCareerGap(career, [], [], skills);
    const orderedIds = result.prioritySkills.map((item) => item.skillId);

    expect(orderedIds).toContain("arrays");
    expect(orderedIds).toContain("binary-search");
    expect(orderedIds.indexOf("arrays")).toBeLessThan(orderedIds.indexOf("binary-search"));
    expect(result.prioritySkills.find((item) => item.skillId === "binary-search")).toMatchObject({
      weight: 0.9,
      isCareerRequirement: true,
    });
  });

  it("returns an explicit empty analysis when the career has no requirements", () => {
    expect(analyzeStudentCareerGap({ required: [] }, [], [], skills)).toMatchObject({
      items: [],
      readiness: 0,
      prioritySkills: [],
      counts: { strong: 0, developing: 0, missing: 0, unverified: 0 },
    });
    expect(analyzeStudentCareerGap(null, [], [], skills).items).toEqual([]);
    expect(careers.length).toBeGreaterThan(0);
  });
});
