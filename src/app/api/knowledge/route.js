import { errorResponse, successResponse } from "../../../lib/apiResponse.js";
import { retrieveLearningSources, KnowledgeSourceError } from "../../../lib/knowledgeSources.js";
import { checkRequestLimit } from "../../../lib/requestLimiter.js";
import { failureResponse } from "../../../lib/teachingResponses.js";

export async function GET(request) {
  const limit = checkRequestLimit(request, "knowledge");
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      "Too many knowledge searches. Please retry later.",
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  const { searchParams } = new URL(request.url);
  const topic = searchParams.get("topic") || "";
  if (topic.trim().length < 3 || topic.length > 120) {
    return errorResponse("INVALID_TOPIC", "Topic must be between 3 and 120 characters.", 400);
  }
  const language = searchParams.get("language") || "javascript";

  try {
    const result = await retrieveLearningSources(topic, language, { allowReferenceSearch: true });
    return successResponse(result);
  } catch (error) {
    if (error instanceof KnowledgeSourceError) {
      return failureResponse(error, "SOURCE_UNAVAILABLE", "Official sources are unavailable.");
    }
    return failureResponse(null, "SOURCE_UNAVAILABLE", "Official sources are unavailable.");
  }
}
