import { describe, expect, it } from "vitest";
import { VisualizationInstructionSchema } from "../src/lib/schemas.js";
import { executeControlledTrace } from "../src/lib/trace/traceEngine.js";
import { getTopicCodePresets } from "../src/lib/trace/topicPresets.js";
import {
  buildDeterministicDemo,
  getTopicVisualPresets,
} from "../src/lib/visualization/deterministicSteppers.js";
import { POST as tracePost } from "../src/app/api/trace/route.js";

describe("controlled trace engine and visualization schemas", () => {
  it("executes a controlled JavaScript subset with loops, arrays, functions, and output", () => {
    const code = [
      "function add(a, b) { return a + b; }",
      "let nums = [1, 2];",
      "nums.push(add(1, 2));",
      "let total = 0;",
      "for (let i = 0; i < nums.length; i++) {",
      "  total += nums[i];",
      "}",
      "console.log(total);",
    ].join("\n");

    const trace = executeControlledTrace(code, { maxSteps: 100 });
    expect(trace.traceKind).toBe("controlled-interpreter");
    expect(trace.truncated).toBe(false);
    expect(trace.output).toEqual(["6"]);
    expect(trace.events.at(-1).status).toBe("completed");
    expect(trace.events.at(-1).variables.total).toBe(6);
  });

  it("prevents infinite loops with maxSteps limit", () => {
    expect(() =>
      executeControlledTrace("let x = 0; while (true) { x++; }", { maxSteps: 15 })
    ).toThrow(/15 steps/i);
  });

  it("rejects unsupported languages and invalid requests on POST /api/trace", async () => {
    const badRes = await tracePost(
      new Request("http://localhost/api/trace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "print(1)", language: "python" }),
      })
    );
    expect(badRes.status).toBe(400);
    const badJson = await badRes.json();
    expect(badJson.error.code).toBe("UNSUPPORTED_TRACE_LANGUAGE");
  });

  it("validates extended visualization types via Zod", () => {
    const parsed = VisualizationInstructionSchema.safeParse({
      type: "sorting",
      frames: [
        {
          label: "Compare indices 0 and 1",
          variables: { i: 0, j: 1 },
          items: [5, 2, 8],
          activeIndexes: [0, 1],
          output: "",
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("executes topic-aware Linked List, Stack, Tree, Sorting, and arbitrary presets in controlled trace", () => {
    const ll = getTopicCodePresets("Linked Lists");
    expect(ll.presets.map((p) => p.label)).toEqual([
      "Traverse List",
      "Insert at Head",
      "Reverse List",
    ]);
    for (const preset of ll.presets) {
      const trace = executeControlledTrace(preset.code, { maxSteps: 100 });
      expect(trace.totalSteps).toBeGreaterThan(0);
      expect(trace.output.length).toBeGreaterThan(0);
    }

    const stackTrace = executeControlledTrace(getTopicCodePresets("Stacks").defaultCode);
    expect(stackTrace.output).toEqual(["30", "2"]);

    const treeTrace = executeControlledTrace(getTopicCodePresets("Binary Trees").defaultCode);
    expect(treeTrace.output).toEqual(["15"]);

    const sortTrace = executeControlledTrace(getTopicCodePresets("Sorting").defaultCode, {
      maxSteps: 120,
    });
    expect(sortTrace.output).toEqual(["[1, 2, 4, 5]"]);

    const customTopic = getTopicCodePresets("Hash Tables");
    expect(customTopic.defaultCode).toContain("Hash Tables");
    const customTrace = executeControlledTrace(customTopic.defaultCode);
    expect(customTrace.output[0]).toBe("Hash Tables");
  });

  it("returns topic-matched deterministic visualiser presets and frames", () => {
    const llVisual = getTopicVisualPresets("Linked Lists");
    expect(llVisual.defaultPresetId).toBe("linked-list-traverse");
    expect(buildDeterministicDemo(llVisual.defaultPresetId).type).toBe("linked-list");

    const stackVisual = getTopicVisualPresets("Stacks");
    expect(buildDeterministicDemo(stackVisual.defaultPresetId).type).toBe("stack");

    const treeVisual = getTopicVisualPresets("Binary Trees");
    expect(buildDeterministicDemo(treeVisual.defaultPresetId).type).toBe("tree");

    const sortVisual = getTopicVisualPresets("Sorting");
    expect(buildDeterministicDemo(sortVisual.defaultPresetId).type).toBe("sorting");
  });
});
