import { errorResponse, successResponse } from "../../../lib/apiResponse.js";
import { readJsonBody } from "../../../lib/readJsonBody.js";
import { checkRequestLimit } from "../../../lib/requestLimiter.js";
import { executeControlledTrace, TraceExecutionError } from "../../../lib/trace/traceEngine.js";
import { TraceRequestSchema } from "../../../lib/trace/traceSchema.js";

export async function POST(request) {
  const limit = checkRequestLimit(request, "trace", { limit: 20, windowMs: 60000 });
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      "Too many trace requests. Please retry later.",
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
      error.message || "Trace request could not be read.",
      error.status || 400
    );
  }

  const parsed = TraceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Trace request does not match the supported contract.", 400);
  }

  try {
    const trace = executeControlledTrace(parsed.data.code, {
      language: parsed.data.language,
      maxSteps: parsed.data.maxSteps,
    });
    return successResponse(trace);
  } catch (error) {
    if (error instanceof TraceExecutionError) {
      return errorResponse(error.code, error.message, error.status);
    }
    return errorResponse("TRACE_FAILED", "Controlled trace execution failed.", 500);
  }
}
