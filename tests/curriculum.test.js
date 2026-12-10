import { describe, expect, it } from "vitest";
import { curricula, CurriculumSchema, curriculumCoverage, filterCurriculum } from "../src/lib/curriculum.js";

describe("curriculum metadata", () => {
  const vtu = curricula[0];

  it("keeps published course records distinct from reviewed module coverage", () => {
    expect(curriculumCoverage(vtu)).toMatchObject({ semesters: 8, courses: 35, modules: 13 });
    expect(vtu.courses.find(({ code }) => code === "1BCB605A").classification).toBe("elective");
    expect(filterCurriculum(vtu, { semester: 8 }).every(({ modules }) => modules.length === 0)).toBe(true);
  });

  it("finds courses by code or a reviewed topic within the selected semester", () => {
    expect(filterCurriculum(vtu, { query: "1bcs302" }).map(({ code }) => code)).toEqual(["1BCS302"]);
    expect(filterCurriculum(vtu, { query: "rank nullity", semester: 1 })).toHaveLength(1);
    expect(filterCurriculum(vtu, { query: "rank nullity", semester: 2 })).toHaveLength(0);
  });

  it("rejects a record without valid verification metadata", () => {
    const course = { ...vtu.courses[0], source: { url: "http://example.com", verifiedOn: "unknown" } };
    expect(CurriculumSchema.safeParse({ ...vtu, courses: [course] }).success).toBe(false);
  });
});
