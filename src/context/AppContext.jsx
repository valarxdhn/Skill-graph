"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import careers from "../data/careers.json";
import skills from "../data/skills.json";
import {
  CareerSelectionSchema,
  LearningHistoryRecordSchema,
  LearningSessionSchema,
  RoadmapTaskIdsSchema,
  SkillIdSchema,
  SkillProgressUpdateSchema,
  StudentSkillAddSchema,
  StudentProfileUpdateSchema,
  StudentSkillSchema,
} from "../lib/schemas.js";
import {
  AppStorageError,
  clearAppState,
  createDefaultAppState,
  loadAppState,
  saveAppState,
} from "../lib/storage.js";
import { buildImprovementEvent } from "../lib/scoring.js";
import {
  createEmptyStudentModel,
  recordLearningAttempt,
  recordTopicExposure,
} from "../lib/teaching/learningState.js";

export const AppContext = createContext(null);

const knownSkillIds = new Set(skills.map((skill) => skill.id));
const knownCareerIds = new Set(careers.map((career) => career.id));

function parseOrThrow(schema, value, label) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(`${label}: ${result.error.issues[0]?.message || "invalid value"}`);
  }
  return result.data;
}

function requireKnownSkill(skillId) {
  const id = parseOrThrow(SkillIdSchema, skillId, "Invalid skill");
  if (!knownSkillIds.has(id)) {
    throw new Error("Choose a skill from the available catalogue.");
  }
  return id;
}

function requireHydrated(hydrated) {
  if (!hydrated) {
    throw new Error("Application data is still loading. Please try again shortly.");
  }
}

export function appReducer(state, action) {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "profile/update":
      return {
        ...state,
        profile: {
          ...state.profile,
          ...action.updates,
          createdAt: state.profile.createdAt || action.at,
          updatedAt: action.at,
        },
      };
    case "career/set":
      return {
        ...state,
        profile: {
          ...state.profile,
          targetCareerId: action.careerId,
          updatedAt: action.at,
        },
      };
    case "student-skill/add":
      return { ...state, studentSkills: [...state.studentSkills, action.skill] };
    case "student-skill/update":
      return {
        ...state,
        studentSkills: state.studentSkills.map((skill) =>
          skill.skillId === action.skillId ? action.skill : skill
        ),
      };
    case "student-skill/remove":
      return {
        ...state,
        studentSkills: state.studentSkills.filter((skill) => skill.skillId !== action.skillId),
      };
    case "skill-progress/update": {
      const current = state.studentSkills.find((skill) => skill.skillId === action.progress.skillId);
      const updatedSkill = {
        skillId: action.progress.skillId,
        status: action.progress.status,
        selfRating: current?.selfRating ?? 3,
        verifiedScore: action.progress.verifiedScore,
        lastAssessedAt: action.progress.lastAssessedAt,
      };
      return {
        ...state,
        studentSkills: current
          ? state.studentSkills.map((skill) =>
              skill.skillId === action.progress.skillId ? updatedSkill : skill
            )
          : [...state.studentSkills, updatedSkill],
        progress: action.progress.assessment
          ? {
              ...state.progress,
              assessments: [...state.progress.assessments, action.progress.assessment],
              improvements: action.progress.improvement
                ? [...state.progress.improvements, action.progress.improvement]
                : state.progress.improvements,
            }
          : state.progress,
      };
    }
    case "roadmap/set-tasks":
      return {
        ...state,
        progress: {
          ...state.progress,
          roadmapTaskIds: action.taskIds,
          completedRoadmapTaskIds: state.progress.completedRoadmapTaskIds.filter((id) =>
            action.taskIds.includes(id)
          ),
        },
      };
    case "roadmap/complete-task": {
      const completed = new Set(state.progress.completedRoadmapTaskIds);
      if (action.completed) {
        completed.add(action.taskId);
      } else {
        completed.delete(action.taskId);
      }
      return {
        ...state,
        progress: {
          ...state.progress,
          completedRoadmapTaskIds: state.progress.roadmapTaskIds.filter((id) =>
            completed.has(id)
          ),
        },
      };
    }
    case "learning/exposure":
      return {
        ...state,
        progress: {
          ...state.progress,
          studentModel: recordTopicExposure(
            state.progress.studentModel || createEmptyStudentModel(),
            { topic: action.topic, skillId: action.skillId || null, at: action.at }
          ),
        },
      };
    case "learning/record":
      return {
        ...state,
        progress: {
          ...state.progress,
          learningHistory: [
            ...(state.progress.learningHistory || []),
            action.record,
          ].slice(-50),
          studentModel: recordLearningAttempt(
            state.progress.studentModel || createEmptyStudentModel(),
            {
              topic: action.record.topic,
              masteryScore: action.record.masteryScore,
              understanding: action.understanding || (
                action.record.masteryScore >= 85
                  ? "mastered"
                  : action.record.masteryScore >= 70
                    ? "solid"
                    : action.record.masteryScore >= 40
                      ? "partial"
                      : "none"
              ),
              misconceptions: action.record.misconceptions || [],
              at: action.record.at,
            }
          ),
        },
      };
    case "learning/save-session": {
      const existing = state.progress.learningSessions || [];
      const filtered = existing.filter((s) => s.id !== action.session.id);
      return {
        ...state,
        progress: {
          ...state.progress,
          learningSessions: [action.session, ...filtered].slice(0, 20),
        },
      };
    }
    case "learning/delete-sessions": {
      const matches = (id) => action.sessionId ? id === action.sessionId : Boolean(id);
      return {
        ...state,
        progress: {
          ...state.progress,
          learningSessions: (state.progress.learningSessions || []).filter((session) => !matches(session.id)),
          learningHistory: (state.progress.learningHistory || []).filter((record) => !matches(record.sessionId)),
        },
      };
    }
    case "learning/toggle-bookmark":
      return {
        ...state,
        progress: {
          ...state.progress,
          learningSessions: (state.progress.learningSessions || []).map((s) =>
            s.id === action.sessionId ? { ...s, bookmarked: !s.bookmarked, updatedAt: action.at } : s
          ),
        },
      };
    case "learning/rename-session":
      return {
        ...state,
        progress: {
          ...state.progress,
          learningSessions: (state.progress.learningSessions || []).map((s) =>
            s.id === action.sessionId ? { ...s, title: action.title, updatedAt: action.at } : s
          ),
        },
      };
    case "reset":
      return createDefaultAppState();
    default:
      return state;
  }
}

export function selectProgress(state) {
  const skillScores = Object.fromEntries(
    state.studentSkills
      .filter((skill) => skill.verifiedScore !== null)
      .map((skill) => [skill.skillId, skill.verifiedScore])
  );
  const taskCount = state.progress.roadmapTaskIds.length;
  const completedCount = state.progress.completedRoadmapTaskIds.length;

  return {
    ...state.progress,
    skillScores,
    completedAssessments: state.progress.assessments.length,
    completedRoadmapTasks: completedCount,
    overallLearningProgress: taskCount ? Math.round((completedCount / taskCount) * 100) : 0,
  };
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, undefined, createDefaultAppState);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState(null);
  const skipInitialSave = useRef(true);
  const skipNextSave = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const result = loadAppState();
      dispatch({ type: "hydrate", state: result.state });
      setStorageError(result.error);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipInitialSave.current) {
      skipInitialSave.current = false;
      return;
    }
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        saveAppState(state);
        setStorageError(null);
      } catch (error) {
        setStorageError(
          error instanceof AppStorageError
            ? error
            : new AppStorageError(
                "STORAGE_WRITE_FAILED",
                "Application data could not be saved.",
                error
              )
        );
      }
    });
    return () => {
      active = false;
    };
  }, [state, hydrated]);

  const updateProfile = useCallback(
    (updates) => {
      requireHydrated(hydrated);
      const validUpdates = parseOrThrow(
        StudentProfileUpdateSchema,
        updates,
        "Profile could not be updated"
      );
      dispatch({ type: "profile/update", updates: validUpdates, at: new Date().toISOString() });
    },
    [hydrated]
  );

  const setTargetCareer = useCallback(
    (careerId) => {
      requireHydrated(hydrated);
      const selection = parseOrThrow(
        CareerSelectionSchema,
        { careerId },
        "Career could not be selected"
      );
      if (selection.careerId && !knownCareerIds.has(selection.careerId)) {
        throw new Error("Choose a career from the available catalogue.");
      }
      dispatch({
        type: "career/set",
        careerId: selection.careerId,
        at: new Date().toISOString(),
      });
    },
    [hydrated]
  );

  const addStudentSkill = useCallback(
    (skillId, options = {}) => {
      requireHydrated(hydrated);
      const input = parseOrThrow(
        StudentSkillAddSchema,
        { skillId, ...options },
        "Skill could not be added"
      );
      if (state.studentSkills.some((skill) => skill.skillId === input.skillId)) {
        throw new Error("This skill is already in your profile.");
      }
      const skill = parseOrThrow(
        StudentSkillSchema,
        {
          ...input,
          verifiedScore: null,
          lastAssessedAt: null,
        },
        "Skill could not be added"
      );
      dispatch({ type: "student-skill/add", skill });
    },
    [hydrated, state.studentSkills]
  );

  const updateStudentSkill = useCallback(
    (skillId, updates) => {
      requireHydrated(hydrated);
      const id = requireKnownSkill(skillId);
      const current = state.studentSkills.find((skill) => skill.skillId === id);
      if (!current) throw new Error("This skill is not in your profile.");
      if (updates.status === "verified") {
        throw new Error("A skill can only be verified by a completed assessment.");
      }
      const skill = parseOrThrow(
        StudentSkillSchema,
        { ...current, ...updates, skillId: id },
        "Skill could not be updated"
      );
      dispatch({ type: "student-skill/update", skillId: id, skill });
    },
    [hydrated, state.studentSkills]
  );

  const removeStudentSkill = useCallback(
    (skillId) => {
      requireHydrated(hydrated);
      const id = requireKnownSkill(skillId);
      dispatch({ type: "student-skill/remove", skillId: id });
    },
    [hydrated]
  );

  const updateSkillProgress = useCallback(
    (progress) => {
      requireHydrated(hydrated);
      const validProgress = parseOrThrow(
        SkillProgressUpdateSchema,
        progress,
        "Skill progress could not be updated"
      );
      requireKnownSkill(validProgress.skillId);
      if (state.progress.assessments.some((item) => item.id === validProgress.assessment?.id)) {
        throw new Error("This assessment has already been recorded.");
      }
      const improvement =
        validProgress.assessment?.total >= 5
          ? buildImprovementEvent(
              validProgress.skillId,
              validProgress.assessment,
              state.progress.assessments
            )
          : null;
      dispatch({
        type: "skill-progress/update",
        progress: { ...validProgress, improvement },
      });
    },
    [hydrated, state.progress.assessments]
  );

  const setRoadmapTasks = useCallback(
    (taskIds) => {
      requireHydrated(hydrated);
      const validTaskIds = parseOrThrow(RoadmapTaskIdsSchema, taskIds, "Roadmap tasks are invalid");
      dispatch({ type: "roadmap/set-tasks", taskIds: validTaskIds });
    },
    [hydrated]
  );

  const completeRoadmapTask = useCallback(
    (taskId, completed = true) => {
      requireHydrated(hydrated);
      const [validTaskId] = parseOrThrow(
        RoadmapTaskIdsSchema,
        [taskId],
        "Roadmap task id is invalid"
      );
      if (!state.progress.roadmapTaskIds.includes(validTaskId)) {
        throw new Error("This task is not in the current roadmap.");
      }
      dispatch({ type: "roadmap/complete-task", taskId: validTaskId, completed: Boolean(completed) });
    },
    [hydrated, state.progress.roadmapTaskIds]
  );

  const recordLearningAssessment = useCallback(
    (record) => {
      requireHydrated(hydrated);
      const validRecord = parseOrThrow(
        LearningHistoryRecordSchema,
        record,
        "Learning assessment could not be recorded"
      );
      dispatch({ type: "learning/record", record: validRecord });
    },
    [hydrated]
  );

  const saveLearningSession = useCallback(
    (session) => {
      requireHydrated(hydrated);
      const validSession = parseOrThrow(
        LearningSessionSchema,
        session,
        "Learning session could not be saved"
      );
      dispatch({ type: "learning/save-session", session: validSession });
    },
    [hydrated]
  );

  const toggleSessionBookmark = useCallback(
    (sessionId) => {
      requireHydrated(hydrated);
      dispatch({ type: "learning/toggle-bookmark", sessionId, at: new Date().toISOString() });
    },
    [hydrated]
  );

  const deleteLearningSessions = useCallback((sessionId = null) => {
    requireHydrated(hydrated);
    dispatch({ type: "learning/delete-sessions", sessionId });
  }, [hydrated]);

  const renameLearningSession = useCallback(
    (sessionId, title) => {
      requireHydrated(hydrated);
      const cleanTitle = String(title || "").trim().slice(0, 140);
      if (!cleanTitle) throw new Error("Session title cannot be empty.");
      dispatch({ type: "learning/rename-session", sessionId, title: cleanTitle, at: new Date().toISOString() });
    },
    [hydrated]
  );

  const resetAppData = useCallback(() => {
    requireHydrated(hydrated);
    skipNextSave.current = true;
    try {
      clearAppState();
      setStorageError(null);
    } catch (error) {
      setStorageError(error);
    }
    dispatch({ type: "reset" });
  }, [hydrated]);

  const value = useMemo(
    () => ({
      profile: state.profile,
      studentSkills: state.studentSkills,
      progress: selectProgress(state),
      hydrated,
      storageError,
      updateProfile,
      setTargetCareer,
      addStudentSkill,
      updateStudentSkill,
      removeStudentSkill,
      updateSkillProgress,
      setRoadmapTasks,
      completeRoadmapTask,
      recordLearningAssessment,
      saveLearningSession,
      deleteLearningSessions,
      toggleSessionBookmark,
      renameLearningSession,
      resetAppData,
    }),
    [
      state,
      hydrated,
      storageError,
      updateProfile,
      setTargetCareer,
      addStudentSkill,
      updateStudentSkill,
      removeStudentSkill,
      updateSkillProgress,
      setRoadmapTasks,
      completeRoadmapTask,
      recordLearningAssessment,
      saveLearningSession,
      deleteLearningSessions,
      toggleSessionBookmark,
      renameLearningSession,
      resetAppData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
