import { describe, expect, it } from "vitest";
import skills from "../src/data/skills.json" with { type: "json" };
import {
  buildSkillRows,
  filterSkillRows,
  summarizeStudentSkills,
} from "../src/lib/skillCatalog.js";

const studentSkills = [
  { skillId: "javascript", status: "claimed", selfRating: 3 },
  { skillId: "sql", status: "needs-work", selfRating: 2 },
  { skillId: "react", status: "verified", selfRating: 4 },
];

const attempts = [
  {
    id: "react-assessment",
    skillId: "react",
    takenAt: "2026-01-02T00:00:00.000Z",
    questionIds: ["q1", "q2", "q3", "q4", "q5"],
    correct: 5,
    total: 5,
    percent: 100,
    misconceptions: [],
  },
];

describe("skill catalogue operations", () => {
  const rows = buildSkillRows(skills, studentSkills, attempts);

  it("searches skill names and aliases without case sensitivity", () => {
    expect(filterSkillRows(rows, { query: "JAVASCRIPT" }).map(({ skill }) => skill.id)).toEqual([
      "javascript",
    ]);
    expect(filterSkillRows(rows, { query: "postgres" }).map(({ skill }) => skill.id)).toContain(
      "postgresql"
    );
  });

  it("filters by category and effective status, including absent skills as missing", () => {
    expect(filterSkillRows(rows, { category: "languages" }).every(
      ({ skill }) => skill.category === "languages"
    )).toBe(true);
    expect(filterSkillRows(rows, { status: "verified" }).map(({ skill }) => skill.id)).toEqual([
      "react",
    ]);
    expect(filterSkillRows(rows, { status: "missing" }).some(
      ({ skill }) => skill.id === "python"
    )).toBe(true);
    expect(filterSkillRows(rows, { query: "not-a-skill" })).toEqual([]);
  });

  it("derives summary counts from student records and assessment history", () => {
    expect(summarizeStudentSkills(rows)).toEqual({
      total: 3,
      claimed: 1,
      verified: 1,
      needsWork: 1,
    });
  });
});
