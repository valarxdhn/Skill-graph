import careers from "../data/careers.json" with { type: "json" };
import skills from "../data/skills.json" with { type: "json" };
import { SKILL_CATEGORY_LABELS } from "./skillCatalog.js";
import { analyzeStudentCareerGap } from "./studentSkillAnalysis.js";
import { generateAdaptiveRecommendations } from "./teaching/learningState.js";

const skillById = new Map(skills.map((item) => [item.id, item]));

export function buildDashboardViewModel({ profile, studentSkills, progress } = {}) {
  const safeProfile = profile && typeof profile === "object" ? profile : {};
  const safeStudentSkills = Array.isArray(studentSkills) ? studentSkills : [];
  const safeProgress = progress && typeof progress === "object" ? progress : {};

  const assessments = Array.isArray(safeProgress.assessments) ? safeProgress.assessments : [];
  const learningHistory = Array.isArray(safeProgress.learningHistory)
    ? safeProgress.learningHistory
    : [];
  const improvements = Array.isArray(safeProgress.improvements) ? safeProgress.improvements : [];
  const roadmapTaskIds = Array.isArray(safeProgress.roadmapTaskIds)
    ? safeProgress.roadmapTaskIds
    : [];
  const completedRoadmapTasks = Number.isFinite(safeProgress.completedRoadmapTasks)
    ? safeProgress.completedRoadmapTasks
    : 0;
  const overallLearningProgress = Number.isFinite(safeProgress.overallLearningProgress)
    ? safeProgress.overallLearningProgress
    : 0;

  const career = careers.find((item) => item.id === safeProfile.targetCareerId) || null;
  const analysis = career
    ? analyzeStudentCareerGap(career, safeStudentSkills, assessments)
    : null;
  const prioritySkills = Array.isArray(analysis?.prioritySkills)
    ? analysis.prioritySkills.map((item) => {
        const catalogSkill = skillById.get(item.skillId);
        return {
          ...item,
          displayName: catalogSkill?.name || item.skillId,
          quizzable: Boolean(catalogSkill?.quizzable),
        };
      })
    : [];
  const readiness = Number.isFinite(analysis?.readiness) ? analysis.readiness : 0;

  const recommendations = generateAdaptiveRecommendations({
    studentModel: safeProgress.studentModel,
    gapAnalysis: analysis,
  });

  const modelTopics = Object.values(safeProgress.studentModel?.topics || {});
  const masteredTopicsCount = modelTopics.filter((t) => t.masteryState === "Mastered").length;
  const verifiedSkillsCount = safeStudentSkills.filter((s) => s.status === "verified").length;
  const inProgressCount =
    safeStudentSkills.filter((s) => s.status === "claimed" || s.status === "needs-work").length +
    modelTopics.filter((t) => !["Not Started", "Mastered"].includes(t.masteryState)).length;

  const lastTopic = modelTopics
    .slice()
    .sort((a, b) => Date.parse(b.lastActivityAt || 0) - Date.parse(a.lastActivityAt || 0))[0];
  const lastHistory = learningHistory.at(-1);
  const continueTopic = lastTopic?.topic || lastHistory?.topic || null;
  const continueLevel = lastHistory?.level || "beginner";
  const continueState = lastTopic?.masteryState || null;

  const activitySeries = [
    ...assessments.map((a) => ({
      label: a.skillId,
      score: a.percent,
      at: a.takenAt || a.at,
      kind: "Assessment",
    })),
    ...learningHistory.map((h) => ({
      label: h.topic,
      score: h.masteryScore,
      at: h.at,
      kind: "Tutor check",
    })),
  ]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(-8);

  const recentEvents = [
    ...assessments.map((a) => ({
      id: `assess-${a.skillId}-${a.takenAt || a.at}`,
      title: `Assessment completed: ${a.skillId}`,
      detail: `Scored ${a.percent}% (${a.correct}/${a.total})`,
      at: a.takenAt || a.at,
    })),
    ...learningHistory.map((h) => ({
      id: `learn-${h.topic}-${h.at}`,
      title: `AI Tutor check: ${h.topic}`,
      detail: `Level ${h.level} · AI-estimated ${h.masteryScore}%`,
      at: h.at,
    })),
    ...improvements.map((imp, idx) => ({
      id: `imp-${imp.skillId}-${imp.at}-${idx}`,
      title: `Skill improvement: ${imp.skillId}`,
      detail: `${imp.before}% → ${imp.after}%`,
      at: imp.at,
    })),
  ]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 6);

  const skillByCategory = Object.entries(SKILL_CATEGORY_LABELS).map(([catKey, catLabel]) => {
    const catSkills = skills.filter((s) => s.category === catKey);
    const verified = catSkills.filter((s) =>
      safeStudentSkills.some((ss) => ss.skillId === s.id && ss.status === "verified")
    ).length;
    const claimed = catSkills.filter((s) =>
      safeStudentSkills.some((ss) => ss.skillId === s.id && ss.status !== "verified")
    ).length;
    return {
      key: catKey,
      label: catLabel,
      total: catSkills.length,
      verified,
      claimed,
      percent: catSkills.length ? Math.round((verified / catSkills.length) * 100) : 0,
    };
  });

  return {
    studentName: safeProfile.name || "Learner",
    career,
    analysis,
    readiness,
    prioritySkills,
    recommendations,
    masteredTopicsCount,
    verifiedSkillsCount,
    inProgressCount,
    assessmentsCount: assessments.length,
    learningChecksCount: learningHistory.length,
    improvementsCount: improvements.length,
    roadmapTaskCount: roadmapTaskIds.length,
    completedRoadmapTasks,
    overallLearningProgress,
    continueTopic,
    continueLevel,
    continueState,
    activitySeries,
    recentEvents,
    skillByCategory,
  };
}
