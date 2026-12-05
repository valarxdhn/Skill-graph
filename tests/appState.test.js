import { describe, expect, it } from "vitest";
import { appReducer, selectProgress } from "../src/context/AppContext.jsx";
import { createDefaultAppState } from "../src/lib/storage.js";

const assessment = {
  id: "assessment-1",
  skillId: "javascript",
  takenAt: "2026-01-02T00:00:00.000Z",
  questionIds: ["q1", "q2", "q3", "q4", "q5"],
  correct: 4,
  total: 5,
  percent: 80,
  misconceptions: [],
};

describe("application state reducer", () => {
  it("updates profile and career selection immutably", () => {
    const initial = createDefaultAppState();
    const withProfile = appReducer(initial, {
      type: "profile/update",
      updates: { name: "Sam", email: "sam@example.com" },
      at: "2026-01-01T00:00:00.000Z",
    });
    const withCareer = appReducer(withProfile, {
      type: "career/set",
      careerId: "backend-developer",
      at: "2026-01-02T00:00:00.000Z",
    });

    expect(initial.profile.name).toBe("");
    expect(withCareer.profile).toMatchObject({
      name: "Sam",
      email: "sam@example.com",
      targetCareerId: "backend-developer",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    });
  });

  it("adds, updates, and removes student skills without changing the catalog", () => {
    const initial = createDefaultAppState();
    const claimed = {
      skillId: "javascript",
      status: "claimed",
      selfRating: 3,
      verifiedScore: null,
      lastAssessedAt: null,
    };
    const added = appReducer(initial, { type: "student-skill/add", skill: claimed });
    const verified = appReducer(added, {
      type: "student-skill/update",
      skillId: "javascript",
      skill: { ...claimed, status: "verified", verifiedScore: 80 },
    });
    const removed = appReducer(verified, {
      type: "student-skill/remove",
      skillId: "javascript",
    });

    expect(initial.studentSkills).toEqual([]);
    expect(added.studentSkills).toEqual([claimed]);
    expect(verified.studentSkills[0]).toMatchObject({ status: "verified", verifiedScore: 80 });
    expect(removed.studentSkills).toEqual([]);
  });

  it("records assessments and computes skill scores and roadmap completion", () => {
    let state = appReducer(createDefaultAppState(), {
      type: "skill-progress/update",
      progress: {
        skillId: "javascript",
        status: "verified",
        verifiedScore: 80,
        lastAssessedAt: assessment.takenAt,
        assessment,
      },
    });

    state = appReducer(state, {
      type: "roadmap/set-tasks",
      taskIds: ["learn-js", "practice-js"],
    });
    state = appReducer(state, {
      type: "roadmap/complete-task",
      taskId: "learn-js",
      completed: true,
    });

    expect(state.progress.assessments).toEqual([assessment]);
    expect(selectProgress(state)).toMatchObject({
      completedAssessments: 1,
      skillScores: { javascript: 80 },
      completedRoadmapTasks: 1,
      overallLearningProgress: 50,
    });
  });

  it("persists only bounded teaching mastery summaries and retains recent history", () => {
    let state = createDefaultAppState();
    const records = Array.from({ length: 51 }, (_, index) => ({
      topic: "JavaScript arrays",
      language: "javascript",
      level: "beginner",
      masteryScore: index,
      misconceptions: [],
      at: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
    }));
    for (const record of records) {
      state = appReducer(state, { type: "learning/record", record });
    }

    expect(state.progress.learningHistory).toHaveLength(50);
    expect(state.progress.learningHistory[0].masteryScore).toBe(1);
    expect(selectProgress(state).learningHistory.at(-1).masteryScore).toBe(50);
  });

  it("appends attempts and creates improvement events for a second valid attempt", () => {
    const first = { ...assessment, id: "assessment-1", percent: 60, correct: 3 };
    const second = { ...assessment, id: "assessment-2", percent: 80, correct: 4 };
    let state = appReducer(createDefaultAppState(), {
      type: "skill-progress/update",
      progress: {
        skillId: "javascript",
        status: "needs-work",
        verifiedScore: 60,
        lastAssessedAt: first.takenAt,
        assessment: first,
        improvement: null,
      },
    });
    state = appReducer(state, {
      type: "skill-progress/update",
      progress: {
        skillId: "javascript",
        status: "verified",
        verifiedScore: 80,
        lastAssessedAt: second.takenAt,
        assessment: second,
        improvement: {
          skillId: "javascript",
          before: 60,
          after: 80,
          at: second.takenAt,
        },
      },
    });

    expect(state.progress.assessments).toHaveLength(2);
    expect(state.progress.improvements).toEqual([
      {
        skillId: "javascript",
        before: 60,
        after: 80,
        at: second.takenAt,
      },
    ]);
    expect(state.studentSkills[0]).toMatchObject({ status: "verified", verifiedScore: 80 });
  });

  it("resets all profile, skill, and progress state", () => {
    const reset = appReducer(
      {
        ...createDefaultAppState(),
        studentSkills: [{ skillId: "javascript" }],
      },
      { type: "reset" }
    );
    expect(reset).toEqual(createDefaultAppState());
  });
});
