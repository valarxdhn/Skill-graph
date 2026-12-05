import { afterEach, describe, expect, it, vi } from "vitest";
import { clearAIResponseCache } from "../src/lib/aiClient.js";
import { clearKnowledgeCache } from "../src/lib/knowledge/index.js";
import { buildTeachingContext } from "../src/lib/teaching/teachingContext.js";
import { planLesson } from "../src/lib/teaching/teachingPlanner.js";
import { selectTeachingStrategy } from "../src/lib/teaching/teachingStrategies.js";
import { orchestrateLesson } from "../src/lib/teaching/teachingEngine.js";

afterEach(() => {
  clearAIResponseCache();
  clearKnowledgeCache();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("AI teaching orchestration engine", () => {
  it("selects prerequisite scaffolding when prerequisites are missing", () => {
    const context = buildTeachingContext({
      topic: "Binary Search",
      language: "javascript",
      learnerLevel: "beginner",
      knownConcepts: [],
      history: [],
      studentSkills: [],
    });
    const strategy = selectTeachingStrategy(context);
    expect(strategy.id).toBe("scaffold-prerequisite");
    const plan = planLesson(context, []);
    expect(plan.effectiveLevel).toBe("beginner");
    expect(plan.prerequisiteBridge.length).toBeGreaterThan(0);
  });

  it("switches to alternative analogy strategy when repeated misconceptions exist", () => {
    const context = buildTeachingContext({
      topic: "JavaScript arrays",
      history: [
        { topic: "JavaScript arrays", language: "javascript", level: "beginner", masteryScore: 55, misconceptions: ["off-by-one", "mutating const"], at: "2026-01-01T00:00:00.000Z" },
      ],
    });
    const strategy = selectTeachingStrategy(context);
    expect(strategy.id).toBe("reteach-analogy");
  });

  it("reports missing AI credentials explicitly without substituting a hardcoded lesson", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        if (String(url).includes("/api/v1/search")) {
          return new Response(
            JSON.stringify({
              documents: [
                {
                  title: "Array",
                  mdn_url: "/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array",
                  summary: "JavaScript arrays store collections of items.",
                  score: 40,
                },
              ],
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          "<main><h1>Array</h1><p>JavaScript arrays are resizable and can contain a mix of different data types.</p></main>",
          { headers: { "Content-Type": "text/html" } }
        );
      })
    );

    const { result } = await orchestrateLesson({
      topic: "JavaScript arrays",
      language: "javascript",
      learnerLevel: "beginner",
    });
    expect(result.usedFallback).toBe(true);
    expect(result.reason).toBe("no-key");
  });
});
