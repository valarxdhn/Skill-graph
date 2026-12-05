export const LEVELS = ["beginner", "intermediate", "advanced"];

export const SKILL_STATUSES = ["missing", "claimed", "verified", "needs-work"];

export const SKILL_CATEGORIES = [
  "programming-basics",
  "dsa",
  "languages",
  "web",
  "database",
  "ai-ml",
  "tools",
  "cs-fundamentals",
];

export const DIFFICULTIES = ["easy", "medium", "hard"];

export const ROADMAP_STATUSES = ["todo", "in-progress", "done"];

/**
 * @typedef {"beginner" | "intermediate" | "advanced"} Level
 * @typedef {"missing" | "claimed" | "verified" | "needs-work"} SkillStatus
 * @typedef {"claimed" | "verified" | "needs-work" | "missing"} StudentSkillStatus
 *
 * @typedef {Object} StudentProfile
 * @property {"student-local"} id
 * @property {string} name
 * @property {string} email
 * @property {string} education
 * @property {string | null} targetCareerId
 * @property {string | null} createdAt
 * @property {string | null} updatedAt
 *
 * @typedef {Object} StudentSkill
 * @property {string} skillId
 * @property {StudentSkillStatus} status
 * @property {number} selfRating
 * @property {number | null} verifiedScore
 * @property {string | null} lastAssessedAt
 *
 * @typedef {Object} ScoringSkill
 * @property {string} skillId
 * @property {Level} level
 *
 * @typedef {Object} AppProgress
 * @property {Attempt[]} assessments
 * @property {ImprovementEvent[]} improvements
 * @property {string[]} roadmapTaskIds
 * @property {string[]} completedRoadmapTaskIds
 *
 * @typedef {Object} AppState
 * @property {1} version
 * @property {StudentProfile} profile
 * @property {StudentSkill[]} studentSkills
 * @property {AppProgress} progress
 *
 * @typedef {Object} Skill
 * @property {string} id
 * @property {string} name
 * @property {string} category
 * @property {string[]} aliases
 * @property {string[]} prerequisites
 * @property {boolean} quizzable
 * @property {boolean} visualLesson
 * @property {boolean} reviewed
 *
 * @typedef {Object} CareerRequirement
 * @property {string} skill
 * @property {number} weight
 *
 * @typedef {Object} Career
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {CareerRequirement[]} required
 * @property {string} source
 * @property {boolean} reviewed
 *
 * @typedef {Object} QuestionOption
 * @property {string} text
 * @property {string | null} misconception
 *
 * @typedef {Object} Question
 * @property {string} id
 * @property {string} skill
 * @property {"easy" | "medium" | "hard"} difficulty
 * @property {string} prompt
 * @property {QuestionOption[]} options
 * @property {number} answerIndex
 * @property {string} explanation
 * @property {boolean} reviewed
 *
 * @typedef {Object} UserSkill
 * @property {string} skillId
 * @property {Level} level
 * @property {"manual" | "resume"} source
 * @property {string} addedAt
 *
 * @typedef {Object} Attempt
 * @property {string} id
 * @property {string} skillId
 * @property {string} takenAt
 * @property {string[]} questionIds
 * @property {number} correct
 * @property {number} total
 * @property {number} percent
 * @property {string[]} misconceptions
 *
 * @typedef {Object} RoadmapStep
 * @property {string} id
 * @property {string} skillId
 * @property {number} order
 * @property {"todo" | "in-progress" | "done"} status
 * @property {string} why
 * @property {string} tip
 * @property {boolean} usedFallback
 * @property {string} [completedAt]
 *
 * @typedef {Object} ImprovementEvent
 * @property {string} skillId
 * @property {number} before
 * @property {number} after
 * @property {string} at
 *
 * @typedef {Object} PredictResult
 * @property {string} skillId
 * @property {boolean} correct
 * @property {string} at
 */
