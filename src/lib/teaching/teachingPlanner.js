import { selectTeachingStrategy } from "./teachingStrategies.js";

const LEVELS = ["beginner", "intermediate", "advanced"];

export function chooseTeachingLevel(requestedLevel, context) {
  const latest = context.latestRecord;
  if (!latest) {
    return { level: requestedLevel, reason: "initial" };
  }
  const currentIndex = LEVELS.indexOf(requestedLevel);
  if (latest.masteryScore < 80) {
    return {
      level: LEVELS[Math.max(0, currentIndex - 1)],
      reason: "reteach-with-simpler-depth",
    };
  }
  if (latest.masteryScore >= 80 && context.previousMisconceptions.length === 0) {
    return {
      level: LEVELS[Math.min(LEVELS.length - 1, currentIndex + 1)],
      reason: "increase-depth",
    };
  }
  return { level: requestedLevel, reason: "reinforce-current-depth" };
}

export function inferVisualizationHint(topic) {
  const lower = String(topic || "").toLocaleLowerCase();
  if (lower.includes("linked list")) return "linked-list";
  if (lower.includes("tree") || lower.includes("bst")) return "tree";
  if (lower.includes("graph") || lower.includes("bfs") || lower.includes("dfs")) return "graph";
  if (lower.includes("sort")) return "sorting";
  if (lower.includes("stack")) return "stack";
  if (lower.includes("queue")) return "queue";
  if (lower.includes("recurs")) return "recursion";
  return "array";
}

export function planLesson(context, sources = []) {
  const levelDecision = chooseTeachingLevel(context.requestedLevel, context);
  const strategy = selectTeachingStrategy(context);

  return {
    topic: context.topic,
    language: context.language,
    effectiveLevel: levelDecision.level,
    adaptationReason: levelDecision.reason,
    strategy,
    prerequisiteBridge: context.missingPrerequisites,
    visualizationHint: inferVisualizationHint(context.topic),
    sourceCount: sources.length,
    assessmentApproach:
      strategy.id === "progressive-deepening"
        ? "edge-case-reasoning"
        : "conceptual-explanation-check",
  };
}
