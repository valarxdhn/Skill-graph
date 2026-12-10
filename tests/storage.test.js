import { afterEach, describe, expect, it } from "vitest";
import {
  APP_STORAGE_KEY,
  AppStorageError,
  clearAppState,
  createDefaultAppState,
  loadAppState,
  migrateAppState,
  saveAppState,
} from "../src/lib/storage.js";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    values,
  };
}

function installStorage(storage) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: storage },
  });
}

afterEach(() => {
  delete globalThis.window;
});

describe("application storage", () => {
  it("keeps completed activities attached to their saved session after reload", () => {
    installStorage(createMemoryStorage());
    const state = createDefaultAppState();
    const at = "2026-01-01T00:00:00.000Z";
    state.progress.learningSessions = [];
    for (const id of ["first", "second"]) {
      state.progress.learningSessions.push({
        id, title: "Binary search", topic: "Binary search", subject: "Algorithms",
        level: "beginner", createdAt: at, updatedAt: at,
        activity: [{ kind: "Practice", note: id, at }],
      });
    }
    saveAppState(state);
    expect(loadAppState().state.progress.learningSessions.map(s => s.activity[0].note)).toEqual(["first", "second"]);
  });

  it("retains optional academic details and learning preferences across a reload", () => {
    const state = createDefaultAppState();
    Object.assign(state.profile, { academicYear: "2", semester: "3", preferredLanguage: "java" });
    expect(migrateAppState(state).profile).toEqual(state.profile);
    expect(() => migrateAppState({ ...state, profile: { ...state.profile, semester: "9" } })).toThrow();
  });

  it("loads a safe default without writing over an empty store", () => {
    const storage = createMemoryStorage();
    installStorage(storage);

    expect(loadAppState()).toEqual({ state: createDefaultAppState(), error: null });
    expect(storage.values.has(APP_STORAGE_KEY)).toBe(false);
  });

  it("saves, reloads, and clears validated state under the versioned key", () => {
    const storage = createMemoryStorage();
    installStorage(storage);
    const state = createDefaultAppState();
    state.profile.name = "Student";
    state.profile.email = "student@example.com";
    state.profile.targetCareerId = "backend-developer";
    state.profile.createdAt = "2026-01-01T00:00:00.000Z";
    state.profile.updatedAt = "2026-01-02T00:00:00.000Z";
    state.studentSkills.push({
      skillId: "javascript",
      status: "claimed",
      selfRating: 4,
      verifiedScore: null,
      lastAssessedAt: null,
    });

    saveAppState(state);
    expect(JSON.parse(storage.getItem(APP_STORAGE_KEY))).toEqual(state);
    expect(loadAppState()).toEqual({ state, error: null });

    clearAppState();
    expect(storage.getItem(APP_STORAGE_KEY)).toBeNull();
  });

  it("returns a safe fallback for corrupt data without deleting or replacing it", () => {
    const storage = createMemoryStorage();
    installStorage(storage);
    storage.setItem(APP_STORAGE_KEY, "{not-json");

    const result = loadAppState();
    expect(result.state).toEqual(createDefaultAppState());
    expect(result.error).toMatchObject({ code: "CORRUPT_DATA" });
    expect(storage.getItem(APP_STORAGE_KEY)).toBe("{not-json");
  });

  it("reports invalid saved state and leaves the stored value intact", () => {
    const storage = createMemoryStorage();
    installStorage(storage);
    storage.setItem(APP_STORAGE_KEY, JSON.stringify({ version: 1, profile: {} }));

    const result = loadAppState();
    expect(result.state).toEqual(createDefaultAppState());
    expect(result.error).toMatchObject({ code: "INVALID_APP_STATE" });
    expect(storage.getItem(APP_STORAGE_KEY)).toBe(JSON.stringify({ version: 1, profile: {} }));
  });

  it("migrates the supported version-zero shape and rejects unknown versions", () => {
    const initial = createDefaultAppState();
    const migrated = migrateAppState({ ...initial, version: 0 });
    expect(migrated.version).toBe(1);
    expect(migrated.profile).toEqual(initial.profile);
    expect(() => migrateAppState({ ...initial, version: 99 })).toThrow(AppStorageError);
  });

  it("adds the new learning-history default when loading existing version-one progress", () => {
    const existing = createDefaultAppState();
    delete existing.progress.learningHistory;

    expect(migrateAppState(existing).progress.learningHistory).toEqual([]);
  });

  it("survives missing and disabled browser storage with an explicit error", () => {
    const result = loadAppState();
    expect(result.state).toEqual(createDefaultAppState());
    expect(result.error).toMatchObject({ code: "STORAGE_UNAVAILABLE" });
    expect(() => saveAppState(createDefaultAppState())).toThrow(AppStorageError);

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        get localStorage() {
          throw new Error("Access denied");
        },
      },
    });
    expect(loadAppState().error).toMatchObject({ code: "STORAGE_UNAVAILABLE" });
  });
});
