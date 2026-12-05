import { errorResponse, successResponse } from "../../../../lib/apiResponse.js";
import { readJsonBody } from "../../../../lib/readJsonBody.js";
import { checkRequestLimit } from "../../../../lib/requestLimiter.js";
import { DynamicQuizRequestSchema } from "../../../../lib/schemas.js";
import { generateDynamicQuiz } from "../../../../lib/teaching/quizEngine.js";
import { failureResponse, generationFailure } from "../../../../lib/teachingResponses.js";

export async function POST(request) {
  const limit = checkRequestLimit(request, "teach-quiz");
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      "Too many quiz generation requests. Please retry later.",
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    return errorResponse(
      error.code || "INVALID_REQUEST",
      error.message || "Quiz request could not be read.",
      error.status || 400
    );
  }

  const parsed = DynamicQuizRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Quiz request does not match the supported contract.", 400);
  }

  try {
    const { topic, language, difficulty, lesson } = parsed.data;
    const output = await generateDynamicQuiz({ topic, language, difficulty, lesson });
    if (output.result.usedFallback) {
      return failureResponse(generationFailure(output.result), "AI_UNAVAILABLE", "Quiz could not be generated.");
    }
    return successResponse({
      quizId: output.quizId,
      topic: output.topic,
      difficulty: output.difficulty,
      questions: output.publicQuestions,
    });
  } catch (error) {
    return failureResponse(error, "QUIZ_GENERATION_FAILED", "Could not generate dynamic quiz.");
  }
}
