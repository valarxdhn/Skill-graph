import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateJSON } from "../aiClient.js";
import { GeneratedQuizSchema } from "../schemas.js";
import { decideAdvancement, evaluateDeterministicChecks } from "./responseEvaluator.js";

const QUIZ_TTL_MS = 30 * 60 * 1000;
const QUIZ_STORE_LIMIT = 200;
const quizStore = new Map();

function rememberQuiz(quizId, quizData) {
  quizStore.delete(quizId);
  quizStore.set(quizId, { ...quizData, createdAt: Date.now() });
  while (quizStore.size > QUIZ_STORE_LIMIT) {
    quizStore.delete(quizStore.keys().next().value);
  }
}

export function getStoredQuiz(quizId) {
  const entry = quizStore.get(quizId);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > QUIZ_TTL_MS) {
    quizStore.delete(quizId);
    return null;
  }
  return entry;
}

export function clearQuizStore() {
  quizStore.clear();
}

export function stripQuizAnswers(quiz) {
  return quiz.questions.map((q) => ({
    id: q.id,
    type: q.type,
    difficulty: q.difficulty,
    prompt: q.prompt,
    codeSnippet: q.codeSnippet || null,
    options: q.options || null,
    hint: q.hint,
    concept: q.concept,
  }));
}

export async function generateDynamicQuiz({ topic, language = "javascript", difficulty = "beginner", lesson }) {
  const system =
    "You are an experienced programming instructor creating a short, concept-grounded quiz from a lesson. Include a mix of multiple-choice, output-prediction, code-reading, or conceptual questions. Return strict JSON matching the schema.";

  const prompt = JSON.stringify({
    task: "Generate 3 lesson-aligned quiz questions (include at least 1 mcq or output-prediction and 1 conceptual question).",
    topic,
    language,
    difficulty,
    lessonSummary: {
      title: lesson.title,
      objectives: lesson.objectives,
      explanation: lesson.explanation,
      examples: lesson.examples,
      commonMistakes: lesson.commonMistakes,
    },
    requirements: [
      "Every question must test understanding of the provided lesson.",
      "For 'mcq' questions, provide 3-4 options and set correctAnswer to the exact matching option string.",
      "For 'output-prediction' or 'code-reading' questions, include a short codeSnippet and expected output in correctAnswer.",
      "For 'conceptual' or 'problem-solving' questions, omit options and set correctAnswer to the key reasoning criteria.",
      "Provide a helpful hint and a clear explanation for every question.",
      "Return ONLY a JSON object matching outputSchema with 2 to 5 questions and no extra keys.",
    ],
    outputSchema: {
      topic: "string",
      difficulty: "beginner | intermediate | advanced",
      questions: [
        {
          id: "q1",
          type: "mcq | conceptual | output-prediction | code-reading | problem-solving",
          difficulty: "beginner | intermediate | advanced",
          prompt: "string (5-500 chars)",
          options: ["optional 2-4 strings for mcq"],
          correctAnswer: "string",
          explanation: "string (5-600 chars)",
          hint: "string",
          concept: "string",
        },
      ],
    },
  });

  const result = await generateJSON({
    task: "practice_generation",
    system,
    prompt,
    schema: GeneratedQuizSchema,
    cacheResponse: false,
  });

  if (result.usedFallback) {
    return { result, quizId: null, publicQuestions: [] };
  }

  const quizId = randomUUID();
  rememberQuiz(quizId, result.data);

  return {
    result,
    quizId,
    topic: result.data.topic,
    difficulty: result.data.difficulty,
    publicQuestions: stripQuizAnswers(result.data),
  };
}

const OpenEndedEvaluationSchema = z
  .object({
    evaluations: z.array(
      z
        .object({
          questionId: z.string(),
          correct: z.boolean(),
          understanding: z.enum(["none", "partial", "solid", "mastered"]),
          feedback: z.string().max(400),
          misconceptions: z.array(z.string().max(120)).max(3),
        })
        .strict()
    ),
  })
  .strict();

export async function scoreDynamicQuiz({ quizId, topic, difficulty, answers, history = [] }) {
  const stored = getStoredQuiz(quizId);
  if (!stored) {
    return { notFound: true };
  }

  const answerMap = new Map(answers.map((a) => [a.questionId, a.answer]));
  const objectiveChecks = [];
  const openEndedItems = [];
  const questionMap = new Map(stored.questions.map((q) => [q.id, q]));

  for (const q of stored.questions) {
    const studentAns = String(answerMap.get(q.id) ?? "").trim();
    const isObjective =
      q.type === "mcq" ||
      q.type === "output-prediction" ||
      (q.type === "code-reading" && (q.options?.length || q.correctAnswer.length <= 40));

    if (isObjective) {
      objectiveChecks.push({
        id: q.id,
        kind: "exact",
        actual: studentAns.toLocaleLowerCase(),
        expected: String(q.correctAnswer).trim().toLocaleLowerCase(),
      });
    } else {
      openEndedItems.push({
        questionId: q.id,
        concept: q.concept,
        prompt: q.prompt,
        expectedCriteria: q.correctAnswer,
        studentAnswer: studentAns,
      });
    }
  }

  const deterministicEval = evaluateDeterministicChecks(objectiveChecks);
  const detMap = new Map(deterministicEval.details.map((d) => [d.id, d.passed]));

  let openEvalMap = new Map();
  let gradingFailure;
  if (openEndedItems.length > 0) {
    const aiRes = await generateJSON({
      task: "semantic_evaluation",
      system:
        "You are an experienced programming teacher evaluating open-ended student quiz answers. Assess conceptual understanding accurately and return strict JSON.",
      prompt: JSON.stringify({
        task: "Evaluate each open-ended answer against its expected reasoning criteria.",
        topic,
        difficulty,
        items: openEndedItems,
        outputSchema: { evaluations: [{questionId: "original question ID", correct: "boolean", understanding: "none | partial | solid | mastered", feedback: "brief explanation, max 400 characters", misconceptions: ["0 to 3 short strings"]}] },
        requirements: "Return exactly one evaluation for each supplied question ID.",
      }),
      schema: OpenEndedEvaluationSchema,
    });
    if (aiRes.usedFallback) {
      gradingFailure = aiRes;
    } else {
      openEvalMap = new Map(aiRes.data.evaluations.map((ev) => [ev.questionId, ev]));
      if (openEndedItems.some(item => !openEvalMap.has(item.questionId))) {
        gradingFailure = { reason: "AI_INVALID_OUTPUT" };
      }
    }
  }

  if (gradingFailure) return { aiEvalUnavailable: true, gradingFailure };

  const results = stored.questions.map((q) => {
    const studentAnswer = String(answerMap.get(q.id) ?? "").trim();
    if (detMap.has(q.id)) {
      const passed = detMap.get(q.id);
      return {
        questionId: q.id,
        type: q.type,
        concept: q.concept,
        correct: passed,
        understanding: passed ? "solid" : "partial",
        studentAnswer,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        feedback: passed
          ? "Correct! Your answer matches the expected result."
          : `Not quite. Review: ${q.explanation}`,
        misconceptions: passed ? [] : [`Misunderstood ${q.concept}`],
      };
    }

    const aiEv = openEvalMap.get(q.id);
    if (aiEv) {
      return {
        questionId: q.id,
        type: q.type,
        concept: q.concept,
        correct: aiEv.correct,
        understanding: aiEv.understanding,
        studentAnswer,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        feedback: aiEv.feedback,
        misconceptions: aiEv.misconceptions,
      };
    }

    return {
      questionId: q.id,
      type: q.type,
      concept: q.concept,
      correct: false,
      understanding: "partial",
      studentAnswer,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      feedback: aiEvalFailed
        ? "AI semantic evaluation was unavailable for this open-ended response. Compare your answer with the reference explanation below."
        : "No response submitted.",
      misconceptions: [],
    };
  });

  const correctCount = results.filter((r) => r.correct).length;
  const scorePercent = results.length ? Math.round((correctCount / results.length) * 100) : 0;
  const allMisconceptions = results.flatMap((r) => r.misconceptions || []);

  const overallUnderstanding =
    scorePercent >= 85
      ? "mastered"
      : scorePercent >= 65
        ? "solid"
        : scorePercent >= 35
          ? "partial"
          : "none";

  const advancement = decideAdvancement({
    semanticEval: {
      understanding: overallUnderstanding,
      misconceptions: allMisconceptions,
      masteryScore: scorePercent,
    },
    deterministicEval,
    priorHistory: history,
    currentLevel: difficulty,
  });

  return {
    notFound: false,
    quizId,
    topic: stored.topic,
    difficulty: stored.difficulty,
    correct: correctCount,
    total: results.length,
    scorePercent,
    understanding: advancement.understanding,
    canAdvance: advancement.canAdvance,
    recommendedAction: advancement.recommendedAction,
    nextLevel: advancement.nextLevel,
    repeatedMisconceptions: advancement.repeatedMisconceptions,
    misconceptions: [...new Set(allMisconceptions)].slice(0, 5),
    results,
    aiEvalUnavailable: false,
    questionCount: questionMap.size,
  };
}
