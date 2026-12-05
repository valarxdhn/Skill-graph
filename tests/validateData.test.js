import { describe, expect, it } from "vitest";
import skills from "../src/data/skills.json" with { type: "json" };
import careers from "../src/data/careers.json" with { type: "json" };
import questions from "../src/data/questions.json" with { type: "json" };
import { validateDatasets } from "../scripts/validateData.js";

describe("validateDatasets", () => {
  it("passes on the real repository datasets", () => {
    const errors = validateDatasets({ skills, careers, questions });
    expect(errors).toEqual([]);
  });

  it("fails on broken prerequisite cycles, unknown career skills, and insufficient questions", () => {
    const brokenSkills = [
      { ...skills[0], id: "a", prerequisites: ["b"], quizzable: true },
      { ...skills[0], id: "b", prerequisites: ["a"], quizzable: false },
    ];
    const brokenCareers = [
      {
        ...careers[0],
        required: [
          ...Array.from({ length: 12 }, (_, idx) => ({
            skill: idx === 0 ? "non-existent" : "a",
            weight: 0.5,
          })),
        ],
      },
    ];
    const brokenQuestions = [questions[0]];

    const errors = validateDatasets({
      skills: brokenSkills,
      careers: brokenCareers,
      questions: brokenQuestions,
    });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.includes("cycle"))).toBe(true);
    expect(errors.some((e) => e.includes("non-existent"))).toBe(true);
  });
});
