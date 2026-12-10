import { describe, expect, it } from "vitest";
import careers from "../src/data/careers.json" with { type: "json" };
import { buildDashboardViewModel } from "../src/lib/dashboardViewModel.js";
import { analyzeStudentCareerGap } from "../src/lib/studentSkillAnalysis.js";
import { generateAdaptiveRecommendations } from "../src/lib/teaching/learningState.js";

describe("dashboard view model and prioritySkills regression tests", () => {
  it("uses the saved assessment date when mixing assessments and tutor checks", () => {
    const takenAt = "2026-10-03T00:00:00.000Z";
    const vm = buildDashboardViewModel({ progress: {
      assessments: [{ skillId: "sql", correct: 4, total: 5, percent: 80, takenAt }],
      learningHistory: [{ topic: "joins", masteryScore: 70, at: "2026-10-01T00:00:00.000Z" }],
    } });
    expect(vm.recentEvents[0].at).toBe(takenAt);
    expect(vm.activitySeries.at(-1).at).toBe(takenAt);
  });

  it("builds selected career readiness and prioritySkills objects cleanly", () => {
    const career = careers[0];
    const vm = buildDashboardViewModel({
      profile: { name: "Alex", targetCareerId: career.id },
      studentSkills: [{ skillId: career.required[0].skill, status: "claimed", selfRating: 3 }],
      progress: {
        assessments: [],
        improvements: [],
        roadmapTaskIds: [],
        completedRoadmapTasks: 0,
        overallLearningProgress: 0,
        learningHistory: [],
        studentModel: { topics: {}, updatedAt: null },
      },
    });

    expect(vm.studentName).toBe("Alex");
    expect(vm.career?.id).toBe(career.id);
    expect(typeof vm.readiness).toBe("number");
    expect(vm.prioritySkills.length).toBeGreaterThan(0);
    expect(vm.prioritySkills[0]).toMatchObject({
      skillId: expect.any(String),
      displayName: expect.any(String),
      status: expect.any(String),
      category: expect.any(String),
    });
    expect(vm.recommendations.length).toBeGreaterThan(0);
  });

  it("handles an empty prioritySkills list when all required career skills are verified", () => {
    const career = careers[0];
    const verifiedSkills = career.required.map((req) => ({
      skillId: req.skill,
      status: "verified",
      selfRating: 5,
      verifiedScore: 95,
      lastAssessedAt: "2026-01-01T00:00:00.000Z",
    }));
    const verifiedAttempts = career.required.map((req) => ({
      skillId: req.skill,
      correct: 5,
      total: 5,
      percent: 100,
      confidence: "Low confidence",
      at: "2026-01-01T00:00:00.000Z",
    }));

    const vm = buildDashboardViewModel({
      profile: { name: "Alex", targetCareerId: career.id },
      studentSkills: verifiedSkills,
      progress: { assessments: verifiedAttempts },
    });

    expect(vm.prioritySkills).toEqual([]);
    expect(vm.readiness).toBe(100);
    expect(vm.verifiedSkillsCount).toBe(verifiedSkills.length);
  });

  it("handles no selected career, no assessments, and no student skills", () => {
    const vm = buildDashboardViewModel({
      profile: { name: "", targetCareerId: null },
      studentSkills: [],
      progress: {},
    });

    expect(vm.studentName).toBe("Learner");
    expect(vm.career).toBeNull();
    expect(vm.analysis).toBeNull();
    expect(vm.prioritySkills).toEqual([]);
    expect(vm.readiness).toBe(0);
    expect(vm.activitySeries).toEqual([]);
    expect(vm.recentEvents).toEqual([]);
    expect(vm.continueTopic).toBeNull();
  });

  it("handles incomplete or missing optional progress fields safely", () => {
    const vm = buildDashboardViewModel({
      profile: undefined,
      studentSkills: undefined,
      progress: undefined,
    });

    expect(vm.studentName).toBe("Learner");
    expect(vm.assessmentsCount).toBe(0);
    expect(vm.learningChecksCount).toBe(0);
    expect(vm.improvementsCount).toBe(0);
    expect(vm.overallLearningProgress).toBe(0);
    expect(vm.skillByCategory.length).toBeGreaterThan(0);
  });

  it("extracts skillId strings from prioritySkills objects in generateAdaptiveRecommendations", () => {
    const analysis = analyzeStudentCareerGap(careers[0], [], []);
    const recs = generateAdaptiveRecommendations({ studentModel: null, gapAnalysis: analysis });
    expect(recs.length).toBeGreaterThan(0);
    expect(typeof recs[0].skillId).toBe("string");
    expect(recs[0].type).toBe("career-gap");
  });
});
