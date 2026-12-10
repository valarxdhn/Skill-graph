import { describe, expect, it } from "vitest";
import { appReducer } from "../src/context/AppContext.jsx";
import { createDefaultAppState, migrateAppState } from "../src/lib/storage.js";

const at = "2026-12-10T00:00:00.000Z";
const first = {
  id: "first-session", subject: "java", topic: "Classes and objects", title: "Class design",
  language: "java", level: "beginner", createdAt: at, updatedAt: at,
  conversation: [{ role: "student", text: "What belongs in a constructor?" }],
};
const second = { ...first, id: "second-session", conversation: [] };

describe("tutor session lifecycle", () => {
  it("keeps two attempts at the same topic independent across persistence", () => {
    let state = createDefaultAppState();
    state = appReducer(state, { type: "learning/save-session", session: first });
    state = appReducer(state, { type: "learning/save-session", session: second });
    const reloaded = migrateAppState(JSON.parse(JSON.stringify(state)));
    expect(reloaded.progress.learningSessions.map(({ id }) => id)).toEqual([second.id, first.id]);
    expect(reloaded.progress.learningSessions[0].conversation).toEqual([]);
    expect(reloaded.progress.learningSessions[1].conversation).toEqual(first.conversation);
  });

  it("recovers valid sessions while preserving unrelated progress", () => {
    const state = createDefaultAppState();
    state.profile.name = "Learner";
    state.progress.learningSessions = [{ id: "invalid" }, first, first];
    const reloaded = migrateAppState(state);
    expect(reloaded.profile.name).toBe("Learner");
    expect(reloaded.progress.learningSessions.map(({ id }) => id)).toEqual([first.id]);
  });

  it("deletes a session and its checks, preserving other sessions and roadmaps", () => {
    const state = createDefaultAppState();
    state.progress.learningSessions = [first, second];
    state.progress.roadmapTaskIds = ["roadmap-task"];
    state.progress.learningHistory = [first, second].map(({ id, topic, level }) => ({
      sessionId: id, topic, level, language: "java", masteryScore: 70, misconceptions: [], at,
    }));
    const updated = appReducer(state, { type: "learning/delete-sessions", sessionId: first.id });
    expect(updated.progress.learningSessions).toEqual([second]);
    expect(updated.progress.learningHistory.map(({ sessionId }) => sessionId)).toEqual([second.id]);
    expect(updated.progress.roadmapTaskIds).toEqual(["roadmap-task"]);
    const cleared = appReducer(updated, { type: "learning/delete-sessions", sessionId: null });
    expect(cleared.progress.learningSessions).toEqual([]);
    expect(cleared.progress.learningHistory).toEqual([]);
  });
});
