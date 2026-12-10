import { errorResponse, successResponse } from "../../../../../lib/apiResponse.js";
import { readJsonBody } from "../../../../../lib/readJsonBody.js";
import { checkRequestLimit } from "../../../../../lib/requestLimiter.js";
import { DynamicQuizScoreRequestSchema } from "../../../../../lib/schemas.js";
import { scoreDynamicQuiz } from "../../../../../lib/teaching/quizEngine.js";
import { failureResponse, generationFailure } from "../../../../../lib/teachingResponses.js";

export async function POST(request) {
  const limit = checkRequestLimit(request, "teach-quiz-score");
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      "Too many quiz scoring requests. Please retry later.",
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
      error.message || "Quiz submission could not be read.",
      error.status || 400
    );
  }

  const parsed = DynamicQuizScoreRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Quiz submission does not match the supported contract.", 400);
  }

  const scored = await scoreDynamicQuiz(parsed.data);
  if (scored.notFound) {
    return errorResponse("QUIZ_NOT_FOUND", "Quiz session expired or not found. Please generate a new quiz.", 404);
  }

  if (scored.aiEvalUnavailable) {
    return failureResponse(generationFailure(scored.gradingFailure), "AI_UNAVAILABLE", "Your written answers could not be graded.");
  }
  return successResponse(scored);
}
