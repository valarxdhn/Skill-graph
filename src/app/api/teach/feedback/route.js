import { errorResponse, successResponse } from "../../../../lib/apiResponse.js";
import { TeachingFeedbackRequestSchema } from "../../../../lib/schemas.js";
import { checkRequestLimit } from "../../../../lib/requestLimiter.js";
import { failureResponse, generationFailure } from "../../../../lib/teachingResponses.js";
import { readJsonBody } from "../../../../lib/readJsonBody.js";
import { orchestrateFeedback } from "../../../../lib/teaching/teachingEngine.js";

const MASTERY_THRESHOLD = 80;

export async function POST(request) {
  const limit = checkRequestLimit(request, "teach-feedback");
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      "Too many teaching requests. Please retry later.",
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
      error.message || "Answer request could not be read.",
      error.status || 400
    );
  }
  const parsed = TeachingFeedbackRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Answer request does not match the supported teaching contract.", 400);
  }

  try {
    const { topic, language, learnerLevel, answer, question, lesson, history } = parsed.data;
    const { result, sourceResult, advancement, deterministicEval } = await orchestrateFeedback({
      topic,
      language,
      learnerLevel,
      answer,
      question,
      lesson,
      history,
    });

    if (result.usedFallback) {
      return failureResponse(generationFailure(result), "AI_UNAVAILABLE", "Feedback could not be generated.");
    }

    const mastered = advancement?.canAdvance ?? result.data.masteryScore >= MASTERY_THRESHOLD;
    return successResponse({
      ...result.data,
      understanding: advancement?.understanding || result.data.understanding || "partial",
      recommendedAction:
        advancement?.recommendedAction || result.data.recommendedAction || "practice_more",
      repeatedMisconceptions: advancement?.repeatedMisconceptions || [],
      evidenceSummary: advancement?.evidenceSummary || null,
      deterministicEval,
      masteryStatus: mastered ? "demonstrated" : "needs-practice",
      nextAction: mastered ? "advance" : "review-and-practice",
      nextLevel: advancement?.nextLevel || learnerLevel,
      masteryThreshold: MASTERY_THRESHOLD,
      contentOrigin: "ai-evaluated-against-retrieved-sources",
      sources: sourceResult.sources,
      sourceCache: sourceResult.cache,
      retrievalWarning: sourceResult.retrievalWarning || null,
    });
  } catch (error) {
    return failureResponse(error, "TEACHING_UNAVAILABLE", "Feedback service is temporarily unavailable.");
  }
}
