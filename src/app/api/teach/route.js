import { errorResponse, successResponse } from "../../../lib/apiResponse.js";
import { checkProviderAvailability } from "../../../lib/aiClient.js";
import { TeachingRequestSchema } from "../../../lib/schemas.js";
import { checkRequestLimit } from "../../../lib/requestLimiter.js";
import { failureResponse, generationFailure } from "../../../lib/teachingResponses.js";
import { readJsonBody } from "../../../lib/readJsonBody.js";
import { orchestrateLesson } from "../../../lib/teaching/teachingEngine.js";

export async function POST(request) {
  const limit = checkRequestLimit(request, "teach");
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
      error.message || "Lesson request could not be read.",
      error.status || 400
    );
  }
  const parsed = TeachingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Lesson request does not match the supported teaching contract.", 400);
  }

  try {
    const provider = checkProviderAvailability("lesson_generation");
    if (!provider.configured) {
      return failureResponse(generationFailure(provider), "AI_UNAVAILABLE", "The lesson could not be generated.");
    }
    const { topic, subject, mode, avoidAnalogies, language, learnerLevel, knownConcepts, history, objective } =
      parsed.data;
    const { result, plan, sourceResult } = await orchestrateLesson({
      topic,
      subject,
      objective,
      mode,
      avoidAnalogies,
      language,
      learnerLevel,
      knownConcepts,
      history,
    });

    if (result.usedFallback) {
      return failureResponse(generationFailure(result), "AI_UNAVAILABLE", "The lesson could not be generated.");
    }
    return successResponse({
      lesson: result.data,
      sources: sourceResult.sources,
      cache: {
        sources: sourceResult.cache,
        lesson: result.cached ? "hit" : "miss",
      },
      teachingLevel: plan.effectiveLevel,
      adaptation: plan.adaptationReason,
      strategy: plan.strategy.id,
      prerequisiteBridge: plan.prerequisiteBridge,
      contentOrigin: "ai-generated-from-retrieved-sources",
      traceKind: "illustrative-not-executed",
      retrievalWarning: sourceResult.retrievalWarning || null,
    });
  } catch (error) {
    return failureResponse(error, "TEACHING_UNAVAILABLE", "The teaching service is temporarily unavailable.");
  }
}
