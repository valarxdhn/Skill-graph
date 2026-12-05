import { describe, expect, it } from "vitest";
import careers from "../src/data/careers.json" with { type: "json" };
import questions from "../src/data/questions.json" with { type: "json" };
import skills from "../src/data/skills.json" with { type: "json" };
import {
  AttemptSchema,
  CareersFileSchema,
  CareerRequirementSchema,
  DifficultySchema,
  ExtractedSkillsAISchema,
  ExtractSkillsRequestSchema,
  ImprovementEventSchema,
  LessonSchema,
  KnownCareerIdSchema,
  KnownSkillIdSchema,
  LevelSchema,
  PredictResultSchema,
  QuestionsFileSchema,
  RoadmapAISchema,
  RoadmapRequestSchema,
  RoadmapStatusSchema,
  RoadmapStepSchema,
  AppStateSchema,
  CareerSelectionSchema,
  SkillProgressUpdateSchema,
  SkillCategorySchema,
  SkillIdSchema,
  SkillsFileSchema,
  StudentProfileFormSchema,
  StudentProfileSchema,
  StudentProfileUpdateSchema,
  StudentSkillAddSchema,
  StudentSkillSchema,
  UserSkillSchema,
} from "../src/lib/schemas.js";
import { SKILL_CATEGORIES } from "../src/lib/types.js";
import { createDefaultAppState } from "../src/lib/storage.js";

describe("domain schemas", () => {
  it("accepts the interconnected seed datasets and rejects invalid records", () => {
    expect(SkillsFileSchema.safeParse(skills).success).toBe(true);
    expect(CareersFileSchema.safeParse(careers).success).toBe(true);
    expect(QuestionsFileSchema.safeParse(questions).success).toBe(true);
    expect(SkillsFileSchema.safeParse([{ ...skills[0], category: "unknown" }]).success).toBe(
      false
    );
    expect(CareerRequirementSchema.safeParse({ skill: "sql", weight: 1.1 }).success).toBe(
      false
    );
    expect(
      QuestionsFileSchema.safeParse([{ ...questions[0], answerIndex: 4 }]).success
    ).toBe(false);
  });

  it("validates the Phase 2 profile, student skill, career, and progress contracts", () => {
    expect(AppStateSchema.safeParse(createDefaultAppState()).success).toBe(true);
    expect(SkillIdSchema.safeParse("javascript").success).toBe(true);
    expect(SkillIdSchema.safeParse("Java Script").success).toBe(false);
    expect(KnownSkillIdSchema.safeParse("not-in-catalogue").success).toBe(false);
    expect(KnownCareerIdSchema.safeParse("not-a-career").success).toBe(false);
    expect(
      StudentProfileSchema.safeParse({
        ...createDefaultAppState().profile,
        email: "student@example.com",
      }).success
    ).toBe(true);
    expect(
      StudentProfileUpdateSchema.safeParse({ email: "not-an-email" }).success
    ).toBe(false);
    expect(StudentProfileUpdateSchema.safeParse({ unexpected: true }).success).toBe(false);
    expect(
      StudentSkillSchema.safeParse({
        skillId: "javascript",
        status: "claimed",
        selfRating: 6,
        verifiedScore: null,
        lastAssessedAt: null,
      }).success
    ).toBe(false);
    expect(CareerSelectionSchema.safeParse({ careerId: "not a career" }).success).toBe(false);
    expect(
      SkillProgressUpdateSchema.safeParse({
        skillId: "javascript",
        status: "verified",
        verifiedScore: 80,
        lastAssessedAt: "2026-01-02T00:00:00.000Z",
        assessment: {
          id: "assessment-1",
          skillId: "sql",
          takenAt: "2026-01-02T00:00:00.000Z",
          questionIds: ["q1"],
          correct: 1,
          total: 1,
          percent: 100,
          misconceptions: [],
        },
      }).success
    ).toBe(false);
  });

  it("validates complete profile submissions and self-reported skill additions", () => {
    const profile = {
      name: "  Sam Student  ",
      email: "student@example.com",
      education: "Computer science",
      targetCareerId: "backend-developer",
    };
    expect(StudentProfileFormSchema.parse(profile)).toMatchObject({
      name: "Sam Student",
      targetCareerId: "backend-developer",
    });

    expect(StudentProfileFormSchema.safeParse({ ...profile, name: "   " }).success).toBe(false);
    expect(StudentProfileFormSchema.safeParse({ ...profile, email: "invalid" }).success).toBe(false);
    expect(
      StudentProfileFormSchema.safeParse({ ...profile, targetCareerId: "unknown-career" }).success
    ).toBe(false);
    expect(StudentProfileFormSchema.safeParse({ ...profile, name: "A".repeat(81) }).success).toBe(
      false
    );

    expect(
      StudentSkillAddSchema.parse({ skillId: "javascript", status: "claimed", selfRating: 4 })
    ).toMatchObject({ status: "claimed", selfRating: 4 });
    expect(StudentSkillAddSchema.safeParse({ skillId: "unknown-skill", selfRating: 3 }).success).toBe(
      false
    );
    expect(StudentSkillAddSchema.safeParse({ skillId: "javascript", status: "verified" }).success).toBe(
      false
    );
    expect(StudentSkillAddSchema.safeParse({ skillId: "javascript", selfRating: 0 }).success).toBe(
      false
    );
  });

  it("rejects duplicate student skill records in persisted application state", () => {
    const state = createDefaultAppState();
    const record = {
      skillId: "javascript",
      status: "claimed",
      selfRating: 3,
      verifiedScore: null,
      lastAssessedAt: null,
    };
    state.studentSkills = [record, record];

    expect(AppStateSchema.safeParse(state).success).toBe(false);
  });

  it("keeps enum schemas aligned with the JavaScript domain constants", () => {
    expect(SKILL_CATEGORIES.every((category) => SkillCategorySchema.safeParse(category).success))
      .toBe(true);
    expect(LevelSchema.safeParse("intermediate").success).toBe(true);
    expect(LevelSchema.safeParse("expert").success).toBe(false);
    expect(DifficultySchema.safeParse("hard").success).toBe(true);
    expect(RoadmapStatusSchema.safeParse("in-progress").success).toBe(true);
  });

  it("validates persisted profile, attempt, roadmap, and progress records", () => {
    expect(
      UserSkillSchema.safeParse({
        skillId: "sql",
        level: "intermediate",
        source: "manual",
        addedAt: "2026-01-01T00:00:00.000Z",
      }).success
    ).toBe(true);
    expect(
      AttemptSchema.safeParse({
        id: "attempt-1",
        skillId: "sql",
        takenAt: "2026-01-01T00:00:00.000Z",
        questionIds: ["sql-q1", "sql-q2", "sql-q3", "sql-q4", "sql-q5"],
        correct: 4,
        total: 5,
        percent: 80,
        misconceptions: [],
      }).success
    ).toBe(true);
    expect(
      AttemptSchema.safeParse({
        id: "attempt-2",
        skillId: "sql",
        takenAt: "2026-01-01T00:00:00.000Z",
        questionIds: [],
        correct: 0,
        total: 0,
        percent: 101,
        misconceptions: [],
      }).success
    ).toBe(false);
    expect(
      RoadmapStepSchema.safeParse({
        id: "step-1",
        skillId: "sql",
        order: 0,
        status: "todo",
        why: "Required by this career.",
        tip: "Practice writing queries.",
        usedFallback: true,
      }).success
    ).toBe(true);
    expect(
      ImprovementEventSchema.safeParse({
        skillId: "sql",
        before: 40,
        after: 80,
        at: "2026-01-02T00:00:00.000Z",
      }).success
    ).toBe(true);
    expect(
      PredictResultSchema.safeParse({
        skillId: "loops",
        correct: true,
        at: "2026-01-02T00:00:00.000Z",
      }).success
    ).toBe(true);
  });

  it("validates extraction and roadmap request/response contracts", () => {
    expect(ExtractSkillsRequestSchema.parse({ text: `  ${"resume ".repeat(8)}  ` }).text).toBe(
      "resume ".repeat(8).trim()
    );
    expect(ExtractSkillsRequestSchema.safeParse({ text: "too short" }).success).toBe(false);
    expect(
      ExtractedSkillsAISchema.safeParse({
        skills: [{ skillId: "sql", level: "beginner", evidence: "Built a small database." }],
      }).success
    ).toBe(true);
    expect(
      RoadmapRequestSchema.safeParse({
        careerId: "backend-developer",
        verified: ["javascript"],
        partial: ["sql"],
        missing: ["system-design"],
      }).success
    ).toBe(true);
    expect(
      RoadmapAISchema.safeParse({
        steps: [{ skillId: "sql", why: "It supports data work.", tip: "Practice joins." }],
      }).success
    ).toBe(true);
  });

  it("accepts lesson contracts and rejects lessons outside supported bounds", () => {
    const checkpoints = ["start", "setup", "loop", "update", "finish"];
    const lesson = {
      skillId: "loops",
      title: "Loop walkthrough",
      traceSource: "example.py",
      input: {},
      visual: { type: "array", arrayVar: "items", pointerVars: ["index"] },
      steps: checkpoints.map((checkpoint, id) => ({
        id,
        checkpoint,
        depth: 0,
        func: "main",
        vars: { index: id },
        returned: null,
      })),
      languages: {
        python: {
          label: "Python",
          code: "for index in range(5):\n    pass",
          lineMap: Object.fromEntries(checkpoints.map((checkpoint) => [checkpoint, 1])),
        },
      },
      checkpointNotes: Object.fromEntries(checkpoints.map((checkpoint) => [checkpoint, "Note"])),
      predict: {
        atStep: 2,
        question: "What is the next index?",
        options: ["2", "3"],
        answerIndex: 0,
        explanation: "The loop begins at index 0.",
      },
      realLife: {
        analogy: "Checking each item in a list.",
        usedIn: ["Processing records"],
        miniProject: "Count matching values.",
        links: [],
      },
      reviewed: false,
    };

    expect(LessonSchema.safeParse(lesson).success).toBe(true);
    expect(LessonSchema.safeParse({ ...lesson, steps: lesson.steps.slice(0, 4) }).success).toBe(
      false
    );
  });
});
