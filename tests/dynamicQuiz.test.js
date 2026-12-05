import { afterEach, describe, expect, it, vi } from "vitest";
import { clearQuizStore } from "../src/lib/teaching/quizEngine.js";

const mocks = vi.hoisted(() => ({
  generateJSON: vi.fn(),
}));

vi.mock("../src/lib/aiClient.js", () => ({
  generateJSON: mocks.generateJSON,
}));

import { POST as generateQuizPost } from "../src/app/api/teach/quiz/route.js";
import { POST as scoreQuizPost } from "../src/app/api/teach/quiz/score/route.js";

const sampleLesson = {
  title: "Array indexes",
  objectives: ["Describe zero-based indexing", "Trace a lookup"],
  prerequisites: ["Values"],
  explanation:
    "A JavaScript array stores an ordered collection. Each position has an index, and this index starts at zero.",
  analogy: "Think of the index as a seat number in a row where numbering starts at zero.",
  examples: [
    {
      scenario: "A class roster has several names.",
      walkthrough: "Use a position number to refer to one name. The first position is zero.",
    },
  ],
  demonstration: [
    { step: "Start with values", observation: "Positions begin at zero." },
    { step: "Choose an index", observation: "The matching value is selected." },
    { step: "Check the boundary", observation: "An index must be within the collection." },
  ],
  commonMistakes: [
    { misconception: "The first index is one.", correction: "JavaScript arrays begin at index zero." },
    { misconception: "Length is the final index.", correction: "Length counts values; final index is length - 1." },
  ],
  checkQuestion: "Why is the last element at index length - 1?",
  exercises: [{ prompt: "Trace nums[1] in [10, 20, 30].", hint: "Start counting at zero." }],
  assessmentPrompt: "Explain zero-based indexing.",
  visualization: {
    type: "array",
    frames: [
      { label: "Initial array", variables: { i: 0 }, items: [10, 20, 30], activeIndexes: [0], output: "" },
    ],
  },
};

afterEach(() => {
  clearQuizStore();
  mocks.generateJSON.mockReset();
});

describe("dynamic quiz generation and scoring", () => {
  it("strips correct answers and explanations before returning generated quiz questions", async () => {
    mocks.generateJSON.mockResolvedValue({
      usedFallback: false,
      data: {
        topic: "JavaScript arrays",
        difficulty: "beginner",
        questions: [
          {
            id: "q1",
            type: "mcq",
            difficulty: "beginner",
            prompt: "What is the index of the first element in a JavaScript array?",
            options: ["0", "1", "-1"],
            correctAnswer: "0",
            explanation: "JavaScript arrays are zero-indexed.",
            hint: "Count from zero.",
            concept: "Zero-based indexing",
          },
          {
            id: "q2",
            type: "conceptual",
            difficulty: "beginner",
            prompt: "Why does arr[arr.length] return undefined?",
            correctAnswer: "Because valid indexes run from 0 to arr.length - 1.",
            explanation: "Index arr.length is one past the final element.",
            hint: "Compare length with last index.",
            concept: "Array bounds",
          },
        ],
      },
    });

    const genRes = await generateQuizPost(
      new Request("http://localhost/api/teach/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: "JavaScript arrays",
          language: "javascript",
          difficulty: "beginner",
          lesson: sampleLesson,
        }),
      })
    );

    expect(genRes.status).toBe(200);
    const genJson = await genRes.json();
    expect(genJson.data.quizId).toBeTruthy();
    expect(genJson.data.questions).toHaveLength(2);
    expect(genJson.data.questions[0].correctAnswer).toBeUndefined();
    expect(genJson.data.questions[0].explanation).toBeUndefined();

    // Now score the quiz (1 MCQ deterministic + 1 conceptual AI-evaluated)
    mocks.generateJSON.mockResolvedValue({
      usedFallback: false,
      data: {
        evaluations: [
          {
            questionId: "q2",
            correct: true,
            understanding: "solid",
            feedback: "Good explanation of zero-based bounds.",
            misconceptions: [],
          },
        ],
      },
    });

    const scoreRes = await scoreQuizPost(
      new Request("http://localhost/api/teach/quiz/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId: genJson.data.quizId,
          topic: "JavaScript arrays",
          difficulty: "beginner",
          answers: [
            { questionId: "q1", answer: "0" },
            { questionId: "q2", answer: "Because indexes start at 0, so length is out of bounds." },
          ],
        }),
      })
    );

    expect(scoreRes.status).toBe(200);
    const scoreJson = await scoreRes.json();
    expect(scoreJson.data.correct).toBe(2);
    expect(scoreJson.data.scorePercent).toBe(100);
    expect(scoreJson.data.results[0].explanation).toBe("JavaScript arrays are zero-indexed.");
  });

  it("returns 404 for unknown or expired quizId", async () => {
    const res = await scoreQuizPost(
      new Request("http://localhost/api/teach/quiz/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId: "missing-quiz-id",
          topic: "JavaScript arrays",
          difficulty: "beginner",
          answers: [{ questionId: "q1", answer: "0" }],
        }),
      })
    );
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error.code).toBe("QUIZ_NOT_FOUND");
  });
});
