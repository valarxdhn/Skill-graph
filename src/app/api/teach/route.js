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
    if (request.headers.get("accept") === "application/x-ndjson") {
      return streamLesson(parsed.data);
    }
    return createLesson(parsed.data);
  } catch (error) {
    return failureResponse(error, "TEACHING_UNAVAILABLE", "The teaching service is temporarily unavailable.");
  }
}

function streamLesson(input) {
  let cancelled = false;
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(event) {
        if (!cancelled) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      }
      const response = await createLesson(input, stage => send({ stage }));
      send({ result: await response.json(), status: response.status, retryAfter: response.headers.get("retry-after") });
      if (!cancelled) controller.close();
    },
    cancel() { cancelled = true; },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}

async function createLesson(input, onStage) {
  try {
    const { topic, subject, mode, avoidAnalogies, language, learnerLevel, knownConcepts, history, objective } =
      input;
    const { result, plan, sourceResult } = await orchestrateLesson({
      onStage,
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
