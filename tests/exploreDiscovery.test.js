import { describe, expect, it } from "vitest";
import skills from "../src/data/skills.json" with { type: "json" };
import { curricula } from "../src/lib/curriculum.js";
import {
  buildExploreDomainCards,
  buildExploreRecommendations,
  computeConceptLearningStatus,
  filterExploreConcepts,
  getAssessmentStats,
  getConceptRelationships,
  getExploreSuggestions,
  getRecentlyExploredConcepts,
} from "../src/lib/exploreDiscovery.js";

describe("Explore Computer Science discovery engine", () => {
  it("builds domain cards with accurate concept counts from skills.json", () => {
    const cards = buildExploreDomainCards(skills);
    const totalCount = cards.reduce((sum, c) => sum + c.conceptCount, 0);
    expect(totalCount).toBe(skills.length);
    expect(cards.every((c) => c.name && c.description && c.sampleTopics.length > 0)).toBe(true);
  });

  it("matches known concepts, aliases, and curriculum topics case-insensitively", () => {
    const aliasResults = filterExploreConcepts(skills, { query: "BFS" });
    expect(aliasResults.some((s) => s.id === "graphs")).toBe(true);

    const noMatch = filterExploreConcepts(skills, { query: "Quantum Annealing XYZ" });
    expect(noMatch).toEqual([]);

    const suggestions = getExploreSuggestions("recursion", skills, curricula, 8);
    expect(suggestions.some((s) => s.topicName.toLowerCase().includes("recursion"))).toBe(true);
  });

  it("filters by domain, learning status, and assessment availability", () => {
    const studentSkillMap = new Map([
      ["arrays", { skillId: "arrays", status: "verified", selfRating: 4 }],
      ["recursion", { skillId: "recursion", status: "needs-work", selfRating: 2 }],
      ["variables", { skillId: "variables", status: "claimed", selfRating: 3 }],
    ]);

    const demonstrated = filterExploreConcepts(skills, {
      statusFilter: "demonstrated",
      studentSkillMap,
    });
    expect(demonstrated.map((s) => s.id)).toEqual(["arrays"]);

    const needsRevision = filterExploreConcepts(skills, {
      statusFilter: "needs-revision",
      studentSkillMap,
    });
    expect(needsRevision.map((s) => s.id)).toEqual(["recursion"]);

    const dsaQuizzable = filterExploreConcepts(skills, {
      category: "dsa",
      assessOnly: true,
      studentSkillMap,
    });
    expect(dsaQuizzable.length).toBeGreaterThan(0);
    expect(dsaQuizzable.every((s) => s.category === "dsa" && s.quizzable)).toBe(true);

    expect(
      computeConceptLearningStatus(
        skills.find((s) => s.id === "variables"),
        studentSkillMap,
        null
      ).label
    ).toBe("Learning");
  });

  it("computes verified prerequisites, dependent concepts, and related concepts", () => {
    const arraysSkill = skills.find((s) => s.id === "arrays");
    const rels = getConceptRelationships(arraysSkill, skills);
    expect(rels.prerequisites.length).toBe(arraysSkill.prerequisites.length);
    expect(rels.unlocks.some((s) => (s.prerequisites || []).includes("arrays"))).toBe(true);
    expect(rels.related.every((s) => s.category === "dsa" && s.id !== "arrays")).toBe(true);
  });

  it("builds grounded recommendations, deduplicated recent sessions, and assessment stats", () => {
    const emptyRecs = buildExploreRecommendations({ skills });
    expect(emptyRecs).toEqual([]);

    const recs = buildExploreRecommendations({
      skills,
      studentSkills: [{ skillId: "recursion", status: "needs-work", selfRating: 2 }],
      assessments: [{ skillId: "sql", scorePercent: 50, completedAt: "2026-12-01T10:00:00Z" }],
    });
    expect(recs.some((r) => r.skillId === "recursion")).toBe(true);
    expect(recs.some((r) => r.skillId === "sql")).toBe(true);

    const recent = getRecentlyExploredConcepts([
      { id: "1", topic: "Arrays", updatedAt: "2026-12-01T10:00:00Z", lesson: {} },
      { id: "2", topic: "arrays", updatedAt: "2026-12-05T10:00:00Z" },
      { id: "3", topic: "Graphs", updatedAt: "2026-12-04T10:00:00Z" },
    ]);
    expect(recent.map((r) => r.sessionId)).toEqual(["2", "3"]);

    const stats = getAssessmentStats("sql", [
      { skillId: "sql", scorePercent: 50, completedAt: "2026-12-01T10:00:00Z" },
      { skillId: "sql", scorePercent: 85, completedAt: "2026-12-03T10:00:00Z" },
    ]);
    expect(stats.attemptCount).toBe(2);
    expect(stats.latestScore).toBe(85);
  });
});
