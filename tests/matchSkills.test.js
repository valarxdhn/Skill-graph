import { describe, expect, it } from "vitest";
import skills from "../src/data/skills.json" with { type: "json" };
import { matchSkills } from "../src/lib/matchSkills.js";

describe("matchSkills", () => {
  it("matches skills case-insensitively via name and aliases", () => {
    const resume = "Built REST APIs with NodeJS, React.js, and Postgres. Used git daily.";
    const ids = matchSkills(resume, skills).map((m) => m.skillId);

    expect(ids).toContain("rest-apis");
    expect(ids).toContain("nodejs");
    expect(ids).toContain("react");
    expect(ids).toContain("postgresql");
    expect(ids).toContain("git");
  });

  it("respects word boundaries so java does not match javascript and c++ matches", () => {
    const jsOnly = matchSkills("3 years of JavaScript and React", skills).map((m) => m.skillId);
    expect(jsOnly).toContain("javascript");
    expect(jsOnly).toContain("react");
    expect(jsOnly).not.toContain("java");

    const cppResume = matchSkills("Systems programming in C++ and Linux", skills).map(
      (m) => m.skillId
    );
    expect(cppResume).toContain("cpp");
    expect(cppResume).toContain("linux-basics");
  });

  it("deduplicates repeated mentions and handles empty/invalid input", () => {
    const dup = matchSkills("Python python PYTHON py", skills);
    expect(dup.filter((m) => m.skillId === "python")).toHaveLength(1);
    expect(dup[0]).toEqual({ skillId: "python", level: "beginner", evidence: "" });

    expect(matchSkills("", skills)).toEqual([]);
    expect(matchSkills(null, skills)).toEqual([]);
    expect(matchSkills("Python", [])).toEqual([]);
  });
});
