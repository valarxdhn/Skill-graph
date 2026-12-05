import { errorResponse, successResponse } from "../../../../../lib/apiResponse.js";
import { getVideoJob } from "../../../../../lib/video/omniVideoClient.js";

export async function GET(request, context) {
  const params = await context.params;
  const jobId = String(params?.jobId || "").trim();
  if (!jobId) {
    return errorResponse("INVALID_REQUEST", "Video job ID is required.", 400);
  }

  const job = getVideoJob(jobId);
  if (!job) {
    return errorResponse("VIDEO_JOB_NOT_FOUND", "Video generation job was not found or expired.", 404);
  }

  const url = new URL(request.url);
  if (url.searchParams.get("mode") === "status") {
    return successResponse({
      jobId: job.jobId,
      status: job.status,
      cached: job.cached,
      model: job.model,
      conceptTitle: job.conceptTitle,
      videoUrl: `/api/teach/video/${job.jobId}`,
      error: job.error,
    });
  }

  if (job.status === "failed") {
    return errorResponse(
      job.error?.code || "VIDEO_GENERATION_FAILED",
      job.error?.message || "Video generation failed.",
      job.error?.status || 502
    );
  }

  if (job.status !== "completed" || !job.buffer) {
    return successResponse(
      {
        jobId: job.jobId,
        status: job.status,
        conceptTitle: job.conceptTitle,
      },
      202
    );
  }

  return new Response(job.buffer, {
    status: 200,
    headers: {
      "Content-Type": job.mimeType || "video/mp4",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
