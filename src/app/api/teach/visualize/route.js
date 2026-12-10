import { errorResponse, successResponse } from "../../../../lib/apiResponse.js";
import { readJsonBody } from "../../../../lib/readJsonBody.js";
import { checkRequestLimit } from "../../../../lib/requestLimiter.js";
import { failureResponse, generationFailure } from "../../../../lib/teachingResponses.js";
import { orchestrateDynamicVisualization } from "../../../../lib/visualization/dynamicVisualizer.js";
import { DynamicVisualizeRequestSchema } from "../../../../lib/visualization/universalSpec.js";

export async function POST(request) {
  const limit = checkRequestLimit(request, "teach-visualize");
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      "Too many visualization generation requests. Please retry later.",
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
      error.message || "Visualization request could not be read.",
      error.status || 400
    );
  }

  const parsed = DynamicVisualizeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      "INVALID_REQUEST",
      "Visualization request does not match the supported contract.",
      400
    );
  }

  try {
    const result = await orchestrateDynamicVisualization(parsed.data);
    if (result.usedFallback) {
      return failureResponse(
        generationFailure(result),
        "VISUALIZATION_UNAVAILABLE",
        "Could not generate a dynamic visualization right now."
      );
    }

    return successResponse({
      visualization: result.spec,
      traceKind: result.traceKind,
      sources: result.sources,
      retrievalWarning: result.retrievalWarning,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    return failureResponse(
      error,
      "VISUALIZATION_UNAVAILABLE",
      "Dynamic visualization generation is temporarily unavailable."
    );
  }
}
