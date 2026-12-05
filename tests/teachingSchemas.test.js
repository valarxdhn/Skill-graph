import { describe, expect, it } from "vitest";
import {
  GeneratedLessonSchema,
  LearningHistoryRecordSchema,
  TeachingFeedbackSchema,
} from "../src/lib/schemas.js";

const lesson = {
  title: "Array indexes",
  objectives: ["Describe zero-based indexing", "Trace a lookup"],
  prerequisites: ["Values"],
  explanation: "A JavaScript array stores an ordered collection. Each position has an index, and this index starts at zero. The index lets you access the value at that position.",
  analogy: "Think of the index as a seat number in a row where numbering starts at zero.",
  examples: [{ scenario: "A class roster has several names.", walkthrough: "Use a position number to refer to one name. The first position is zero." }],
  demonstration: [
    { step: "Start with three values", observation: "The positions are 0, 1, and 2." },
    { step: "Choose position 1", observation: "The second value is selected." },
    { step: "Check the boundary", observation: "Position 3 is outside this three-value collection." },
  ],
  commonMistakes: [
    { misconception: "The first index is one.", correction: "JavaScript arrays begin at index zero." },
    { misconception: "Length is the final index.", correction: "Length counts values; the final index is one less." },
  ],
  checkQuestion: "Why is the last index one less than the array length?",
  exercises: [{ prompt: "Explain the valid indexes for four elements.", hint: "Start counting from zero." }],
  assessmentPrompt: "Explain how you would safely access the final array item.",
  visualization: {
    type: "array",
    frames: [
      { label: "Three values", items: ["A", "B", "C"], activeIndexes: [1], variables: { length: 3 }, output: "" },
    ],
  },
};

describe("dynamic teaching contracts", () => {
  it("accepts a bounded structured lesson and rejects executable visualization fields", () => {
    expect(GeneratedLessonSchema.safeParse(lesson).success).toBe(true);
    expect(
      GeneratedLessonSchema.safeParse({
        ...lesson,
        visualization: {
          ...lesson.visualization,
          frames: [{ ...lesson.visualization.frames[0], code: "window.alert(1)" }],
        },
      }).success
    ).toBe(false);
  });

  it("validates learning history needed for adaptive depth", () => {
    expect(
      LearningHistoryRecordSchema.safeParse({
        topic: "JavaScript arrays",
        language: "javascript",
        level: "beginner",
        masteryScore: 72,
        misconceptions: ["Index starts at one"],
        at: "2026-01-02T00:00:00.000Z",
      }).success
    ).toBe(true);
    expect(
      LearningHistoryRecordSchema.safeParse({
        topic: "arrays",
        language: "python",
        level: "beginner",
        masteryScore: 101,
        misconceptions: [],
        at: "not-a-date",
      }).success
    ).toBe(false);
  });

  it("bounds feedback fields and mastery values", () => {
    expect(
      TeachingFeedbackSchema.safeParse({
        feedback: "Your explanation correctly identifies zero-based indexing.",
        misconceptions: [],
        alternativeExplanation: "Imagine numbered positions starting from zero.",
        masteryScore: 80,
      }).success
    ).toBe(true);
    expect(
      TeachingFeedbackSchema.safeParse({
        feedback: "Completed.",
        misconceptions: [],
        alternativeExplanation: "Review.",
        masteryScore: 101,
      }).success
    ).toBe(false);
  });
});
