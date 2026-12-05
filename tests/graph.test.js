import { describe, expect, it } from "vitest";
import {
  expandWithPrerequisites,
  hasCycle,
  topologicalOrder,
} from "../src/lib/graph.js";

describe("graph", () => {
  const dagSkills = [
    { id: "variables", name: "Variables", prerequisites: [] },
    { id: "loops", name: "Loops", prerequisites: ["variables"] },
    { id: "arrays", name: "Arrays", prerequisites: ["loops"] },
    { id: "binary-search", name: "Binary Search", prerequisites: ["arrays", "loops"] },
    { id: "git", name: "Git", prerequisites: [] },
  ];

  it("detects cycles accurately", () => {
    expect(hasCycle([])).toBe(false);
    expect(hasCycle(dagSkills)).toBe(false);

    const cyclic = [
      { id: "a", name: "A", prerequisites: ["b"] },
      { id: "b", name: "B", prerequisites: ["c"] },
      { id: "c", name: "C", prerequisites: ["a"] },
    ];
    expect(hasCycle(cyclic)).toBe(true);

    const selfLoop = [{ id: "a", name: "A", prerequisites: ["a"] }];
    expect(hasCycle(selfLoop)).toBe(true);
  });

  it("expands transitive prerequisites while excluding verified skills", () => {
    const expanded = expandWithPrerequisites(["binary-search"], dagSkills, ["variables"]);
    expect(expanded.sort()).toEqual(["arrays", "binary-search", "loops"]);
  });

  it("orders skills topologically with weight-descending then name-ascending tie-break", () => {
    const ids = ["binary-search", "arrays", "loops", "variables", "git"];
    const weights = { git: 0.9, variables: 0.5 };
    const ordered = topologicalOrder(ids, dagSkills, weights);

    // git and variables both have inDegree 0; git has higher weight so comes first.
    expect(ordered[0]).toBe("git");
    expect(ordered.indexOf("variables")).toBeLessThan(ordered.indexOf("loops"));
    expect(ordered.indexOf("loops")).toBeLessThan(ordered.indexOf("arrays"));
    expect(ordered.indexOf("arrays")).toBeLessThan(ordered.indexOf("binary-search"));
  });
});
