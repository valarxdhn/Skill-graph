import { describe, expect, it } from "vitest";
import { VisualizationInstructionSchema } from "../src/lib/schemas.js";
import { executeControlledTrace } from "../src/lib/trace/traceEngine.js";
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
});
