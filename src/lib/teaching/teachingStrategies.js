export const TEACHING_STRATEGIES = {
  "concept-introduction": {
    id: "concept-introduction",
    label: "Concept Introduction",
    guidance:
      "Introduce one core concept at a time using a concrete real-world analogy and a simple non-overwhelming example. Ask a reasoning check question without revealing the answer.",
  },
  "scaffold-prerequisite": {
    id: "scaffold-prerequisite",
    label: "Prerequisite Scaffolding",
    guidance:
      "Briefly bridge missing prerequisite concepts before introducing the target topic. Keep the cognitive load low and verify understanding of the foundation first.",
  },
  "reteach-analogy": {
    id: "reteach-analogy",
    label: "Alternative Analogy & Misconception Repair",
    guidance:
      "Address prior misconceptions directly using a fresh analogy and contrasting example. Do not repeat the same explanation style.",
  },
  "guided-practice": {
    id: "guided-practice",
    label: "Guided Problem-Solving",
    guidance:
      "Connect the concept to a practical programming scenario. Encourage independent reasoning with targeted hints rather than giving away the solution.",
  },
  "progressive-deepening": {
    id: "progressive-deepening",
    label: "Progressive Deepening",
    guidance:
      "The learner has demonstrated solid foundational understanding. Introduce edge cases, complexity/tradeoffs, and deeper mental models.",
  },
};

export function selectTeachingStrategy(context) {
  if (context.missingPrerequisites.length > 0 && context.attemptCount === 0) {
    return TEACHING_STRATEGIES["scaffold-prerequisite"];
  }
  if (context.previousMisconceptions.length >= 2) {
    return TEACHING_STRATEGIES["reteach-analogy"];
  }
  if (context.latestRecord) {
    if (context.latestRecord.masteryScore < 65) {
      return TEACHING_STRATEGIES["reteach-analogy"];
    }
    if (context.latestRecord.masteryScore < 80) {
      return TEACHING_STRATEGIES["guided-practice"];
    }
    return TEACHING_STRATEGIES["progressive-deepening"];
  }
  return TEACHING_STRATEGIES["concept-introduction"];
}
