import { errorResponse, successResponse } from "../../../../lib/apiResponse.js";
import { readJsonBody } from "../../../../lib/readJsonBody.js";
import { checkRequestLimit } from "../../../../lib/requestLimiter.js";
import { MicroConceptVideoRequestSchema } from "../../../../lib/schemas.js";
import { failureResponse } from "../../../../lib/teachingResponses.js";
import { OmniVideoError, startConceptVideoJob } from "../../../../lib/video/omniVideoClient.js";

export async function POST(request) {
  const limit = checkRequestLimit(request, "teach-video", { limit: 6, windowMs: 60000 });
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      `Too many video generation requests. Retry available in ${limit.retryAfterSeconds} seconds.`,
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  let body;
  try {
    body = await readJsonBody(request, 16000);
  } catch (error) {
    return errorResponse(
      error.code || "INVALID_REQUEST",
      error.message || "Video generation request could not be read.",
      error.status || 400
    );
  }

  const parsed = MicroConceptVideoRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      "INVALID_REQUEST",
      "Video generation request does not match the supported contract.",
      400
    );
  }

  try {
    const { regenerate, ...input } = parsed.data;
    const job = startConceptVideoJob(input, { regenerate });
    return successResponse(
      {
        jobId: job.jobId,
        status: job.status,
        cached: job.cached,
        model: job.model,
        conceptTitle: job.conceptTitle,
        videoUrl: `/api/teach/video/${job.jobId}`,
      },
      job.status === "completed" ? 200 : 202
    );
  } catch (error) {
    if (error instanceof OmniVideoError) {
      return failureResponse(error, error.code, error.message);
    }
    return errorResponse("VIDEO_GENERATION_FAILED", "Could not start video generation.", 500);
  }
}
