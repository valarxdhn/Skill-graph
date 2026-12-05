import { describe, expect, it } from "vitest";
import skillsData from "../src/data/skills.json" with { type: "json" };
import {
  CONCEPT_COVERAGE,
  getConceptVisualisation,
  resolveConceptId,
} from "../src/lib/visualization/conceptRegistry.js";
import { VisualizationInstructionSchema } from "../src/lib/schemas.js";

describe("Universal Interactive Visualisation Engine - Concept Registry", () => {
  it("covers all 45 skills from skills.json explicitly", () => {
    const allSkillIds = skillsData.map((s) => s.id);
    const coveredIds = new Set(CONCEPT_COVERAGE.map((item) => item.id));

    expect(allSkillIds.length).toBe(45);
    for (const id of allSkillIds) {
      expect(coveredIds.has(id)).toBe(true);
    }
  });

  it("selects concept-specific visualisations across every major CS category", () => {
    const expectations = [
      ["variables", "memory-flow", "controlled-interpreter"],
      ["conditionals", "memory-flow", "controlled-interpreter"],
      ["loops", "array", "controlled-interpreter"],
      ["recursion", "recursion", "controlled-interpreter"],
      ["arrays", "array", "controlled-interpreter"],
      ["strings", "string", "controlled-interpreter"],
      ["linked-lists", "linked-list", "deterministic-demo"],
      ["stacks-queues", "stack", "deterministic-demo"],
      ["hashing", "hash-table", "deterministic-demo"],
      ["sorting", "sorting", "controlled-interpreter"],
      ["binary-search", "searching", "controlled-interpreter"],
      ["trees", "tree", "deterministic-demo"],
      ["graphs", "graph", "deterministic-demo"],
      ["oop-basics", "oop", "deterministic-demo"],
      ["sql", "sql-table", "deterministic-demo"],
      ["operating-systems", "system-flow", "deterministic-demo"],
      ["computer-networks", "system-flow", "deterministic-demo"],
      ["git", "system-flow", "deterministic-demo"],
    ];

    for (const [topic, expectedType, expectedTraceKind] of expectations) {
      const result = getConceptVisualisation(topic);
      expect(result.supported).toBe(true);
      expect(result.traceKind).toBe(expectedTraceKind);
      expect(result.visualization.type).toBe(expectedType);
      expect(result.visualization.sourceCode).toBeTruthy();
      expect(result.visualization.frames.length).toBeGreaterThan(0);

      for (const frame of result.visualization.frames) {
        expect(frame.label).toBeTruthy();
        expect(frame.explanation).toBeTruthy();
      }
    }
  });

  it("resolves human-readable topic titles and aliases accurately", () => {
    expect(resolveConceptId("Linked Lists")).toBe("linked-lists");
    expect(resolveConceptId("Bubble Sort")).toBe("sorting");
    expect(resolveConceptId("Binary Search")).toBe("binary-search");
    expect(resolveConceptId("REST APIs")).toBe("rest-apis");
    expect(resolveConceptId("C++")).toBe("cpp");
  });

  it("marks unsupported concepts explicitly rather than faking animations", () => {
    const unsupported = getConceptVisualisation("tailwind");
    expect(unsupported.supported).toBe(false);
    expect(unsupported.visualization).toBeNull();
    expect(unsupported.reason).toBeTruthy();

    const unknown = getConceptVisualisation("quantum-teleportation-xyz");
    expect(unknown.supported).toBe(false);
    expect(unknown.visualization).toBeNull();
    expect(unknown.reason).toContain("No verified deterministic visualization");
  });

  it("validates new visualization primitive types against VisualizationInstructionSchema", () => {
    const sqlSample = getConceptVisualisation("sql").visualization;
    const oopSample = getConceptVisualisation("oop-basics").visualization;
    const hashSample = getConceptVisualisation("hashing").visualization;
    const flowSample = getConceptVisualisation("operating-systems").visualization;

    expect(VisualizationInstructionSchema.safeParse(sqlSample).success).toBe(true);
    expect(VisualizationInstructionSchema.safeParse(oopSample).success).toBe(true);
    expect(VisualizationInstructionSchema.safeParse(hashSample).success).toBe(true);
    expect(VisualizationInstructionSchema.safeParse(flowSample).success).toBe(true);
  });
});
