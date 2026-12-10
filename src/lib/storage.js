import { AppStateSchema, LearningSessionSchema } from "./schemas.js";

export const APP_STORAGE_KEY = "skillgraph:v1";
export const APP_STATE_VERSION = 1;

export class AppStorageError extends Error {
  constructor(code, message, cause) {
    super(message, { cause });
    this.name = "AppStorageError";
    this.code = code;
  }
}

export function createDefaultAppState() {
  return {
    version: APP_STATE_VERSION,
    profile: {
      id: "student-local",
      name: "",
      email: "",
      education: "",
      targetCareerId: null,
      createdAt: null,
      updatedAt: null,
    },
    studentSkills: [],
    progress: {
      assessments: [],
      improvements: [],
      roadmapTaskIds: [],
      completedRoadmapTaskIds: [],
      learningHistory: [],
    },
  };
}

function getLocalStorage() {
  if (typeof window === "undefined") {
    throw new AppStorageError(
      "STORAGE_UNAVAILABLE",
      "Browser storage is only available in the browser."
    );
  }

  try {
    return window.localStorage;
  } catch (error) {
    throw new AppStorageError(
      "STORAGE_UNAVAILABLE",
      "Browser storage is unavailable or disabled.",
      error
    );
  }
}

function validateAppState(state) {
  const result = AppStateSchema.safeParse(state);
  if (!result.success) {
    throw new AppStorageError(
      "INVALID_APP_STATE",
      "Saved application data does not match the current data format."
    );
  }
  return result.data;
}

function recoverSavedSessions(progress) {
  if (progress.learningSessions === undefined) return progress;
  const records = Array.isArray(progress.learningSessions) ? progress.learningSessions : [];
  const seen = new Set();
  const learningSessions = [];
  for (const record of records) {
    const result = LearningSessionSchema.safeParse(record);
    if (!result.success || seen.has(result.data.id)) continue;
    seen.add(result.data.id);
    learningSessions.push(result.data);
    if (learningSessions.length === 20) break;
  }
  return { ...progress, learningSessions };
}

export function migrateAppState(savedState) {
  if (!savedState || typeof savedState !== "object" || Array.isArray(savedState)) {
    throw new AppStorageError("INVALID_APP_STATE", "Saved application data is invalid.");
  }

  if (savedState.version === APP_STATE_VERSION) {
    const defaults = createDefaultAppState();
    return validateAppState({
      ...savedState,
      profile: savedState.profile,
      studentSkills: savedState.studentSkills ?? defaults.studentSkills,
      progress: recoverSavedSessions({
        ...defaults.progress,
        ...(savedState.progress && typeof savedState.progress === "object"
          ? savedState.progress
          : {}),
      }),
    });
  }

  if (savedState.version === 0) {
    const defaults = createDefaultAppState();
    const legacyProfile =
      savedState.profile && typeof savedState.profile === "object" ? savedState.profile : {};
    const legacyProgress =
      savedState.progress && typeof savedState.progress === "object"
        ? savedState.progress
        : {};

    return validateAppState({
      version: APP_STATE_VERSION,
      profile: { ...defaults.profile, ...legacyProfile },
      studentSkills: savedState.studentSkills ?? defaults.studentSkills,
      progress: recoverSavedSessions({ ...defaults.progress, ...legacyProgress }),
    });
  }

  throw new AppStorageError(
    "UNSUPPORTED_VERSION",
    "Saved application data uses an unsupported version."
  );
}

export function loadAppState() {
  try {
    const storage = getLocalStorage();
    const serialized = storage.getItem(APP_STORAGE_KEY);
    if (serialized === null) {
      return { state: createDefaultAppState(), error: null };
    }

    let savedState;
    try {
      savedState = JSON.parse(serialized);
    } catch (error) {
      return {
        state: createDefaultAppState(),
        error: new AppStorageError(
          "CORRUPT_DATA",
          "Saved application data could not be read. It has not been changed.",
          error
        ),
      };
    }

    return { state: migrateAppState(savedState), error: null };
  } catch (error) {
    const storageError =
      error instanceof AppStorageError
        ? error
        : new AppStorageError(
            "STORAGE_READ_FAILED",
            "Application data could not be loaded from browser storage.",
            error
          );
    return { state: createDefaultAppState(), error: storageError };
  }
}

export function saveAppState(state) {
  const validatedState = validateAppState(state);

  try {
    getLocalStorage().setItem(APP_STORAGE_KEY, JSON.stringify(validatedState));
  } catch (error) {
    if (error instanceof AppStorageError) {
      throw error;
    }
    throw new AppStorageError(
      "STORAGE_WRITE_FAILED",
      "Application data could not be saved to browser storage.",
      error
    );
  }
}

export function clearAppState() {
  try {
    getLocalStorage().removeItem(APP_STORAGE_KEY);
  } catch (error) {
    if (error instanceof AppStorageError) {
      throw error;
    }
    throw new AppStorageError(
      "STORAGE_CLEAR_FAILED",
      "Application data could not be cleared from browser storage.",
      error
    );
  }
}
