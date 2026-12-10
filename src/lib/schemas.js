import { avatarNames, defaultAvatar } from "./avatars.js";
import { z } from "zod";
import { UniversalVisualSpecSchema } from "./visualization/universalSpec.js";
import careers from "../data/careers.json" with { type: "json" };
import skills from "../data/skills.json" with { type: "json" };
import {
  DIFFICULTIES,
  LEVELS,
  ROADMAP_STATUSES,
  SKILL_CATEGORIES,
} from "./types.js";

export const LevelSchema = z.enum(LEVELS);
export const SkillCategorySchema = z.enum(SKILL_CATEGORIES);
export const DifficultySchema = z.enum(DIFFICULTIES);
export const RoadmapStatusSchema = z.enum(ROADMAP_STATUSES);

export const SkillSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Skill id must be lowercase kebab-case"),
  name: z.string().min(1),
  category: SkillCategorySchema,
  aliases: z.array(z.string().min(1)),
  prerequisites: z.array(z.string().min(1)),
  quizzable: z.boolean(),
  visualLesson: z.boolean(),
  reviewed: z.boolean(),
});

export const SkillsFileSchema = z.array(SkillSchema).min(1);

export const CareerRequirementSchema = z.object({
  skill: z.string().min(1),
  weight: z.number().gt(0).lte(1),
});

export const CareerSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Career id must be lowercase kebab-case"),
  name: z.string().min(1),
  description: z.string().min(1),
  required: z.array(CareerRequirementSchema).min(12).max(20),
  source: z.string().min(1),
  reviewed: z.boolean(),
});

export const CareersFileSchema = z.array(CareerSchema).min(1);

export const QuestionOptionSchema = z.object({
  text: z.string().min(1),
  misconception: z.string().min(1).nullable(),
});

export const QuestionSchema = z.object({
  id: z.string().min(1),
  skill: z.string().min(1),
  difficulty: DifficultySchema,
  prompt: z.string().min(1),
  options: z.array(QuestionOptionSchema).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  reviewed: z.boolean(),
});

export const QuestionsFileSchema = z.array(QuestionSchema).min(1);

export const UserSkillSchema = z.object({
  skillId: z.string().min(1),
  level: LevelSchema,
  source: z.enum(["manual", "resume"]),
  addedAt: z.string().min(1),
});

export const AttemptSchema = z.object({
  id: z.string().min(1),
  skillId: z.string().min(1),
  takenAt: z.string().min(1),
  questionIds: z.array(z.string().min(1)).min(1),
  correct: z.number().int().min(0),
  total: z.number().int().min(1),
  percent: z.number().min(0).max(100),
  misconceptions: z.array(z.string()),
});

export const RoadmapStepSchema = z.object({
  id: z.string().min(1),
  skillId: z.string().min(1),
  order: z.number().int().min(0),
  status: RoadmapStatusSchema,
  why: z.string().min(1),
  tip: z.string().min(1),
  usedFallback: z.boolean(),
  completedAt: z.string().optional(),
});

export const ImprovementEventSchema = z.object({
  skillId: z.string().min(1),
  before: z.number().min(0).max(100),
  after: z.number().min(0).max(100),
  at: z.string().min(1),
});

export const LearningLevelSchema = z.enum(LEVELS);
export const TutorLanguageSchema = z.enum(["javascript", "python", "java", "sql", "general"]);

export const LearningHistoryRecordSchema = z
  .object({
    topic: z.string().trim().min(3).max(120),
    language: TutorLanguageSchema,
    sessionId: z.string().min(1).max(80).optional(),
    level: LearningLevelSchema,
    masteryScore: z.number().int().min(0).max(100),
    misconceptions: z.array(z.string().trim().min(1).max(120)).max(5),
    at: z.string().datetime(),
  })
  .strict();

const VisualizationValueSchema = z.union([
  z.string().max(120),
  z.number().finite(),
  z.boolean(),
  z.array(z.union([z.string().max(80), z.number().finite()])).max(12),
]);

export const VisualizationInstructionSchema = z
  .object({
    type: z.enum([
      "array",
      "string",
      "linked-list",
      "stack",
      "queue",
      "tree",
      "graph",
      "sorting",
      "searching",
      "recursion",
      "dp",
      "variables",
      "trace",
      "memory-flow",
      "hash-table",
      "sql-table",
      "oop",
      "system-flow",
    ]),
    sourceCode: z.string().max(4000).optional(),
    frames: z
      .array(
        z
          .object({
            label: z.string().trim().min(1).max(100),
            variables: z.record(z.string().max(40), VisualizationValueSchema).default({}),
            items: z
              .array(z.union([z.string().max(80), z.number().finite()]))
              .max(12)
              .default([]),
            activeIndexes: z.array(z.number().int().min(0).max(11)).max(12).default([]),
            nodes: z
              .array(
                z.object({
                  id: z.string().max(40),
                  label: z.string().max(60),
                  parentId: z.string().max(40).nullable().optional(),
                })
              )
              .max(16)
              .optional(),
            edges: z
              .array(
                z.object({
                  from: z.string().max(40),
                  to: z.string().max(40),
                })
              )
              .max(24)
              .optional(),
            explanation: z.string().max(300).optional(),
            line: z.number().int().min(1).max(200).nullable().optional(),
            callStack: z.array(z.string().max(120)).max(16).optional(),
            completed: z.boolean().optional(),
            output: z.string().max(200).default(""),
          })
          .strict()
      )
      .min(1)
      .max(16),
  })
  .strict();

export const GeneratedLessonSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    objectives: z.array(z.string().trim().min(1).max(180)).min(2).max(4),
    prerequisites: z.array(z.string().trim().min(1).max(120)).max(4),
    explanation: z.string().trim().min(80).max(3000),
    analogy: z.string().trim().min(20).max(600),
    examples: z
      .array(
        z
          .object({
            scenario: z.string().trim().min(1).max(240),
            walkthrough: z.string().trim().min(1).max(800),
          })
          .strict()
      )
      .min(1)
      .max(2),
    demonstration: z
      .array(
        z
          .object({
            step: z.string().trim().min(1).max(180),
            observation: z.string().trim().min(1).max(300),
          })
          .strict()
      )
      .min(3)
      .max(6),
    commonMistakes: z
      .array(
        z
          .object({
            misconception: z.string().trim().min(1).max(180),
            correction: z.string().trim().min(1).max(300),
          })
          .strict()
      )
      .min(2)
      .max(4),
    checkQuestion: z.string().trim().min(10).max(400),
    exercises: z
      .array(
        z
          .object({
            prompt: z.string().trim().min(1).max(300),
            hint: z.string().trim().min(1).max(180),
          })
          .strict()
      )
      .min(1)
      .max(3),
    assessmentPrompt: z.string().trim().min(10).max(400),
    sections: z
      .array(
        z
          .object({
            title: z.string().trim().min(1).max(120),
            explanation: z.string().trim().min(1).max(1200),
            sourceIndex: z.number().int().min(0).max(3).optional(),
            codeExample: z.string().max(800).optional(),
            codeLanguage: z.string().max(40).optional(),
            lineExplanations: z
              .array(
                z
                  .object({
                    line: z.number().int().min(1),
                    explanation: z.string().trim().min(1).max(240),
                  })
                  .strict()
              )
              .max(20)
              .optional(),
          })
          .strict()
      )
      .max(5)
      .optional(),
    visualization: VisualizationInstructionSchema,
  })
  .strict();

export const DynamicQuizQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(60),
    type: z.enum(["mcq", "conceptual", "output-prediction", "code-reading", "problem-solving"]),
    difficulty: LearningLevelSchema,
    prompt: z.string().trim().min(5).max(500),
    codeSnippet: z.string().max(600).optional(),
    options: z.array(z.string().trim().min(1).max(200)).min(2).max(4).optional(),
    correctAnswer: z.string().trim().min(1).max(600),
    explanation: z.string().trim().min(5).max(600),
    hint: z.string().trim().min(1).max(240),
    concept: z.string().trim().min(1).max(120),
  })
  .strict();

export const GeneratedQuizSchema = z
  .object({
    topic: z.string().trim().min(1).max(120),
    difficulty: LearningLevelSchema,
    questions: z.array(DynamicQuizQuestionSchema).min(2).max(5),
  })
  .strict();

export const DynamicQuizRequestSchema = z
  .object({
    topic: z.string().trim().min(3).max(120),
    language: TutorLanguageSchema,
    difficulty: LearningLevelSchema,
    lesson: GeneratedLessonSchema,
  })
  .strict();

export const DynamicQuizScoreRequestSchema = z
  .object({
    quizId: z.string().trim().min(1).max(120),
    topic: z.string().trim().min(3).max(120),
    difficulty: LearningLevelSchema,
    answers: z
      .array(
        z
          .object({
            questionId: z.string().trim().min(1).max(60),
            answer: z.string().max(2000),
          })
          .strict()
      )
      .min(1)
      .max(5),
    history: z.array(LearningHistoryRecordSchema).max(5).default([]),
  })
  .strict();

export const TeachingFeedbackSchema = z
  .object({
    understanding: z.enum(["none", "partial", "solid", "mastered"]).optional(),
    conceptsUnderstood: z.array(z.string().trim().min(1).max(120)).max(8).optional(),
    misconceptions: z.array(z.string().trim().min(1).max(120)).max(5),
    feedback: z.string().trim().min(1).max(1000),
    recommendedAction: z
      .enum(["advance", "alternative_explanation", "practice_more", "prerequisite_review"])
      .optional(),
    evidence: z.array(z.string().trim().min(1).max(200)).max(6).optional(),
    confidence: z.number().min(0).max(1).optional(),
    alternativeExplanation: z.string().trim().min(1).max(1000),
    masteryScore: z.number().int().min(0).max(100),
  })
  .strict();

export const RetrievedSourceSchema = z
  .object({
    sourceName: z.string().trim().min(1).max(120).optional(),
    sourceCategory: z
      .enum(["official-docs", "public-repo", "educational-api", "open-educational-resource"])
      .optional(),
    title: z.string().trim().min(1).max(200),
    url: z.string().url().max(1000),
    excerpt: z.string().trim().min(80).max(4000),
    retrievedAt: z.string().datetime(),
    contentHash: z.string().regex(/^[a-f0-9]{64}$/),
    relevanceScore: z.number().min(0).max(1),
    reliability: z.enum(["official", "reference", "community"]),
    reliabilityScore: z.number().min(0).max(1),
    freshness: z.enum(["fresh", "stale"]),
    attribution: z.string().trim().min(1).max(300),
    license: z.string().trim().min(1).max(200),
  })
  .strict();

export const SourceChatRequestSchema = z
  .object({
    topic: z.string().trim().min(3).max(120),
    language: TutorLanguageSchema.default("javascript"),
    subject: z.string().trim().max(80).optional(),
    question: z.string().trim().min(2).max(1000),
    lessonTitle: z.string().trim().max(120).optional(),
    lessonExplanation: z.string().trim().max(3000).optional(),
    sources: z
      .array(
        z.object({
          title: z.string().max(200),
          url: z.string().url().max(1000),
          excerpt: z.string().max(4000),
        })
      )
      .max(4)
      .default([]),
    conversation: z
      .array(
        z.object({
          role: z.enum(["student", "tutor"]),
          text: z.string().max(1200),
        })
      )
      .max(8)
      .default([]),
    visualizationContext: z
      .object({
        title: z.string().max(140).optional(),
        approach: z.string().max(60).optional(),
        stepIndex: z.number().int().min(0).max(50).optional(),
        stepTitle: z.string().max(120).optional(),
        whatChanged: z.string().max(300).optional(),
        whyItChanged: z.string().max(300).optional(),
        selectedObject: z.string().max(240).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const SourceChatResponseSchema = z
  .object({
    answer: z.string().trim().min(1).max(2000),
    groundedInSources: z.boolean(),
    citations: z.array(z.string().max(240)).max(5),
    sourceNote: z.string().trim().min(1).max(300),
  })
  .strict();

export const LearningSessionSchema = z
  .object({
    id: z.string().min(1).max(80),
    subject: z.string().min(1).max(80),
    topic: z.string().min(1).max(120),
    title: z.string().min(1).max(140),
    level: LearningLevelSchema,
    language: TutorLanguageSchema.optional(),
    objective: z.string().trim().min(3).max(240).optional(),
    lesson: GeneratedLessonSchema.optional(),
    scene: UniversalVisualSpecSchema.optional(),
    sceneReferences: z.array(z.object({title: z.string().max(200), url: z.url({protocol: /^https$/}).max(1000)})).max(4).optional(),
    activity: z.array(z.object({
      kind: z.enum(["Lesson", "Visual explanation", "Tutor question", "Practice", "Quiz", "Code trace"]),
      note: z.string().max(1800), at: z.string().datetime(),
    })).max(30).optional(),
    references: z.array(RetrievedSourceSchema.omit({ excerpt: true }).extend({
      url: z.url({ protocol: /^https$/ }).max(1000),
    })).max(4).optional(),
    conversation: z.array(z.object({
      role: z.enum(["student", "tutor"]),
      text: z.string().max(2000),
      groundedInSources: z.boolean().optional(),
      citations: z.array(z.string().max(240)).max(5).optional(),
      sourceNote: z.string().max(300).optional(),
    })).max(6).optional(),
    bookmarked: z.boolean().default(false),
    usedAnalogies: z.array(z.string().max(120)).max(8).default([]),
    savedExplanations: z.array(z.string().max(600)).max(5).default([]),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const MicroConceptVideoRequestSchema = z
  .object({
    subject: z.string().trim().min(1).max(80).default("Computer Science"),
    lessonTitle: z.string().trim().max(120).default(""),
    conceptTitle: z.string().trim().min(2).max(140),
    conceptExplanation: z.string().trim().min(10).max(1500),
    learnerLevel: LearningLevelSchema.default("beginner"),
    example: z.string().trim().max(400).optional(),
    regenerate: z.boolean().default(false),
  })
  .strict();

export const TeachingModeSchema = z.enum([
  "beginner",
  "conceptual",
  "visual",
  "code",
  "practice",
  "revision",
]);

export const TeachingRequestSchema = z
  .object({
    topic: z.string().trim().min(3).max(120),
    subject: z.string().trim().min(2).max(80).optional(),
    mode: TeachingModeSchema.optional(),
    avoidAnalogies: z.array(z.string().max(120)).max(5).optional(),
    language: TutorLanguageSchema,
    objective: z.string().trim().min(3).max(240).optional(),
    learnerLevel: LearningLevelSchema,
    knownConcepts: z.array(z.string().trim().min(1).max(80)).max(12),
    history: z.array(LearningHistoryRecordSchema).max(5),
  })
  .strict();

export const TeachingFeedbackRequestSchema = z
  .object({
    topic: z.string().trim().min(3).max(120),
    language: TutorLanguageSchema,
    learnerLevel: LearningLevelSchema,
    answer: z.string().trim().min(3).max(2000),
    question: z.string().trim().min(10).max(400),
    lesson: GeneratedLessonSchema,
    history: z.array(LearningHistoryRecordSchema).max(5),
  })
  .strict();


export const PredictResultSchema = z.object({
  skillId: z.string().min(1),
  correct: z.boolean(),
  at: z.string().min(1),
});

const KEBAB_CASE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const OptionalEmailSchema = z.string().trim().email().or(z.literal(""));
const ProfileNameSchema = z.string().trim().max(80);
const ProfileEducationSchema = z.string().trim().max(160);
const knownSkillIds = new Set(skills.map((skill) => skill.id));
const knownCareerIds = new Set(careers.map((career) => career.id));

export const SkillIdSchema = z
  .string()
  .regex(KEBAB_CASE_ID, "Skill id must be lowercase kebab-case");

export const CareerIdSchema = z
  .string()
  .regex(KEBAB_CASE_ID, "Career id must be lowercase kebab-case");

export const KnownSkillIdSchema = SkillIdSchema.refine(
  (id) => knownSkillIds.has(id),
  "Skill id is not in the catalogue"
);

export const KnownCareerIdSchema = CareerIdSchema.refine(
  (id) => knownCareerIds.has(id),
  "Career id is not in the catalogue"
);

export const StudentSkillStatusSchema = z.enum([
  "claimed",
  "verified",
  "needs-work",
  "missing",
]);

const studyProfileFields = {
  university: z.string().trim().max(120).optional(),
  academicYear: z.enum(["", "1", "2", "3", "4"]).optional(),
  semester: z.enum(["", "1", "2", "3", "4", "5", "6", "7", "8"]).optional(),
  scheme: z.string().trim().max(80).optional(),
  preferredLevel: z.enum(["", "beginner", "intermediate", "advanced"]).optional(),
  preferredLanguage: z.enum(["", "javascript", "python", "java", "sql"]).optional(),
  learningObjective: z.string().trim().max(160).optional(),
};

export const StudentProfileSchema = z
  .object({
    ...studyProfileFields,
    avatarId: z.enum(Object.keys(avatarNames)).catch(defaultAvatar).optional(),
    id: z.literal("student-local"),
    name: z.string().max(80),
    email: OptionalEmailSchema,
    education: z.string().max(160),
    targetCareerId: KnownCareerIdSchema.nullable(),
    createdAt: z.string().datetime().nullable(),
    updatedAt: z.string().datetime().nullable(),
  })
  .strict();

export const StudentProfileUpdateSchema = z
  .object({
    ...studyProfileFields,
    avatarId: z.enum(Object.keys(avatarNames)).optional(),
    name: ProfileNameSchema.min(1).optional(),
    email: OptionalEmailSchema.optional(),
    education: ProfileEducationSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one profile field");

export const StudentProfileFormSchema = z
  .object({
    ...studyProfileFields,
    name: ProfileNameSchema.min(1),
    email: OptionalEmailSchema,
    education: ProfileEducationSchema,
    targetCareerId: KnownCareerIdSchema.nullable(),
  })
  .strict();

export const StudentSkillSchema = z
  .object({
    skillId: KnownSkillIdSchema,
    status: StudentSkillStatusSchema,
    selfRating: z.number().int().min(1).max(5),
    verifiedScore: z.number().min(0).max(100).nullable(),
    lastAssessedAt: z.string().datetime().nullable(),
  })
  .strict();

export const StudentSkillAddSchema = z
  .object({
    skillId: KnownSkillIdSchema,
    status: z.enum(["claimed", "needs-work"]).default("claimed"),
    selfRating: z.number().int().min(1).max(5).default(3),
  })
  .strict();

export const CareerSelectionSchema = z
  .object({ careerId: KnownCareerIdSchema.nullable() })
  .strict();

export const SkillProgressUpdateSchema = z
  .object({
    skillId: KnownSkillIdSchema,
    status: StudentSkillStatusSchema,
    verifiedScore: z.number().min(0).max(100).nullable(),
    lastAssessedAt: z.string().datetime().nullable(),
    assessment: AttemptSchema.optional(),
  })
  .strict()
  .refine(
    (value) => !value.assessment || value.assessment.skillId === value.skillId,
    "Assessment skillId must match the progress skillId"
  );

export const AssessmentAnswerSchema = z.object({
  questionId: z.string().min(1),
  selectedIndex: z.number().int().min(0).max(3),
});

export const AssessmentScoreRequestSchema = z
  .object({
    skillId: KnownSkillIdSchema,
    answers: z.array(AssessmentAnswerSchema).min(1).max(20),
  })
  .strict()
  .refine(
    (value) => new Set(value.answers.map((answer) => answer.questionId)).size === value.answers.length,
    "Question ids must be unique"
  );

export const RoadmapTaskIdsSchema = z
  .array(z.string().trim().min(1))
  .refine((ids) => new Set(ids).size === ids.length, "Roadmap task ids must be unique");

export const StudentModelTopicSchema = z
  .object({
    topic: z.string().trim().min(1).max(120),
    skillId: z.string().nullable().default(null),
    exposureCount: z.number().int().min(0).default(0),
    lessonsOpened: z.number().int().min(0).default(0),
    lessonsCompleted: z.number().int().min(0).default(0),
    attempts: z.number().int().min(0).default(0),
    revisionCount: z.number().int().min(0).default(0),
    assessmentScores: z.array(z.number().min(0).max(100)).max(20).default([]),
    understandingLevels: z.array(z.enum(["none", "partial", "solid", "mastered"])).max(20).default([]),
    problemSolvingScores: z.array(z.number().min(0).max(100)).max(20).default([]),
    misconceptionLog: z.array(z.string().max(120)).max(30).default([]),
    repeatedMisconceptions: z
      .array(
        z.object({
          key: z.string().max(120),
          label: z.string().max(120),
          occurrences: z.number().int().min(1),
        })
      )
      .max(10)
      .default([]),
    masteryEvidence: z
      .array(
        z.object({
          at: z.string().datetime(),
          understanding: z.enum(["none", "partial", "solid", "mastered"]),
          score: z.number().min(0).max(100),
          note: z.string().max(240),
        })
      )
      .max(20)
      .default([]),
    masteryState: z
      .enum(["Not Started", "Introduced", "Learning", "Practicing", "Improving", "Mastered"])
      .default("Not Started"),
    lastActivityAt: z.string().datetime().nullable().default(null),
  })
  .strict();

export const StudentModelSchema = z
  .object({
    topics: z.record(z.string().max(120), StudentModelTopicSchema).default({}),
    updatedAt: z.string().datetime().nullable().default(null),
  })
  .strict();

export const AppProgressSchema = z
  .object({
    assessments: z.array(AttemptSchema.extend({ skillId: KnownSkillIdSchema })),
    improvements: z.array(ImprovementEventSchema),
    roadmapTaskIds: RoadmapTaskIdsSchema,
    completedRoadmapTaskIds: RoadmapTaskIdsSchema,
    learningHistory: z.array(LearningHistoryRecordSchema).max(50).default([]),
    learningSessions: z.array(LearningSessionSchema).max(20).optional(),
    studentModel: StudentModelSchema.optional(),
  })
  .strict()
  .refine(
    ({ roadmapTaskIds, completedRoadmapTaskIds }) =>
      completedRoadmapTaskIds.every((id) => roadmapTaskIds.includes(id)),
    "Completed roadmap tasks must exist in the roadmap"
  );

export const AppStateSchema = z
  .object({
    version: z.literal(1),
    profile: StudentProfileSchema,
    studentSkills: z
      .array(StudentSkillSchema)
      .refine(
        (studentSkills) =>
          new Set(studentSkills.map((skill) => skill.skillId)).size === studentSkills.length,
        "Student skills must be unique"
      ),
    progress: AppProgressSchema,
  })
  .strict();

export const ExtractSkillsRequestSchema = z.object({
  text: z.string().trim().min(50).max(8000),
});

export const ExtractedSkillItemSchema = z.object({
  skillId: z.string().min(1),
  level: LevelSchema,
  evidence: z.string().max(100),
});

export const ExtractedSkillsAISchema = z.object({
  skills: z.array(ExtractedSkillItemSchema),
});

export const RoadmapRequestSchema = z.object({
  careerId: z.string().min(1),
  verified: z.array(z.string().min(1)),
  partial: z.array(z.string().min(1)),
  missing: z.array(z.string().min(1)),
});

export const RoadmapAISchema = z.object({
  steps: z.array(
    z.object({
      skillId: z.string().min(1),
      why: z.string().min(1),
      tip: z.string().min(1),
    })
  ),
});

export const LessonSchema = z.object({
  skillId: z.string().min(1),
  title: z.string().min(1),
  traceSource: z.string().min(1),
  input: z.record(z.string(), z.unknown()),
  visual: z.object({
    type: z.enum(["array", "variables", "callstack", "bars"]),
    arrayVar: z.string().optional(),
    pointerVars: z.array(z.string()).optional(),
  }),
  steps: z
    .array(
      z.object({
        id: z.number().int().min(0),
        checkpoint: z.string().min(1),
        depth: z.number().int().min(0),
        func: z.string().min(1),
        vars: z.record(z.string(), z.unknown()),
        returned: z.unknown().nullable(),
      })
    )
    .min(5)
    .max(60),
  languages: z.record(
    z.string(),
    z.object({
      label: z.string().min(1),
      code: z.string().min(1),
      lineMap: z.record(z.string(), z.number().int().min(1)),
    })
  ),
  checkpointNotes: z.record(z.string(), z.string().min(1)),
  predict: z.object({
    atStep: z.number().int().min(0),
    question: z.string().min(1),
    options: z.array(z.string().min(1)).min(2),
    answerIndex: z.number().int().min(0),
    explanation: z.string().min(1),
  }),
  realLife: z.object({
    analogy: z.string().min(1),
    usedIn: z.array(z.string().min(1)).min(1),
    miniProject: z.string().min(1),
    links: z.array(
      z.object({
        title: z.string().min(1),
        url: z.string().min(1),
      })
    ),
  }),
  reviewed: z.boolean(),
});
