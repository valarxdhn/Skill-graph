import { describe, expect, it } from "vitest";
import { detectRepeatedMisconceptions } from "../src/lib/teaching/misconceptionDetector.js";
import { decideAdvancement, evaluateDeterministicChecks } from "../src/lib/teaching/responseEvaluator.js";
import {
  createEmptyStudentModel,
  generateAdaptiveRecommendations,
  recordLearningAttempt,
  recordTopicExposure,
} from "../src/lib/teaching/learningState.js";

describe("hybrid evaluation and adaptive student model", () => {
  it("evaluates deterministic checks independently of AI reasoning", () => {
    const evalResult = evaluateDeterministicChecks([
      { id: "q1", kind: "number", actual: 5, expected: 5 },
      { id: "q2", kind: "mcq", actual: 1, expected: 2 },
    ]);
    expect(evalResult.passed).toBe(1);
    expect(evalResult.total).toBe(2);
    expect(evalResult.allPassed).toBe(false);
    expect(evalResult.score).toBe(50);
  });

  it("blocks advancement when repeated misconceptions exist even if score is high", () => {
    const decision = decideAdvancement({
      semanticEval: {
        understanding: "solid",
        misconceptions: ["Off-by-one indexing"],
        masteryScore: 85,
      },
      priorHistory: [
        { masteryScore: 75, misconceptions: ["off-by-one indexing"] },
      ],
      currentLevel: "beginner",
    });
    expect(decision.canAdvance).toBe(false);
    expect(decision.recommendedAction).toBe("prerequisite_review");
    expect(decision.repeatedMisconceptions.length).toBe(1);
  });

  it("requires multiple pieces of positive evidence before marking Mastered", () => {
    let model = createEmptyStudentModel();
    model = recordTopicExposure(model, { topic: "JavaScript arrays", skillId: "javascript" });
    expect(model.topics["javascript arrays"].masteryState).toBe("Introduced");

    model = recordLearningAttempt(model, {
      topic: "JavaScript arrays",
      skillId: "javascript",
      masteryScore: 85,
      understanding: "solid",
      misconceptions: [],
    });
    expect(model.topics["javascript arrays"].masteryState).toBe("Practicing");

    model = recordLearningAttempt(model, {
      topic: "JavaScript arrays",
      skillId: "javascript",
      masteryScore: 90,
      understanding: "mastered",
      misconceptions: [],
    });
    expect(model.topics["javascript arrays"].masteryState).toBe("Mastered");
  });

  it("prioritizes repeated misconceptions in adaptive recommendations", () => {
    let model = createEmptyStudentModel();
    model = recordLearningAttempt(model, {
      topic: "Binary Search",
      skillId: "binary-search",
      masteryScore: 50,
      understanding: "partial",
      misconceptions: ["Integer overflow in mid"],
    });
    model = recordLearningAttempt(model, {
      topic: "Binary Search",
      skillId: "binary-search",
      masteryScore: 55,
      understanding: "partial",
      misconceptions: ["integer overflow in mid"],
    });

    const repeated = detectRepeatedMisconceptions([{ misconceptions: ["Integer overflow in mid"] }], ["integer overflow in mid"]);
    expect(repeated).toHaveLength(1);

    const recs = generateAdaptiveRecommendations({ studentModel: model });
    expect(recs[0].type).toBe("misconception-review");
    expect(recs[0].topic).toBe("Binary Search");
  });
});
