import { errorResponse } from "./apiResponse.js";

export function failureResponse(error, fallbackCode, fallbackMessage) {
  const status = Number.isInteger(error?.status) ? error.status : 503;
  const code = error?.code || fallbackCode;
  const message = error?.message || fallbackMessage;
  const headers =
    error?.retryAfterSeconds && Number.isFinite(error.retryAfterSeconds)
      ? { "Retry-After": String(error.retryAfterSeconds) }
      : {};
  return errorResponse(code, message, status, headers);
}

export function generationFailure(result) {
  const code = result.reason || "AI_UNAVAILABLE";
  const messages = {
    "no-key": "No server-side AI provider key is configured.",
    "no-model": "No AI model identifier is configured for the selected provider.",
    "invalid-provider": "The configured AI provider is not supported.",
    "invalid-schema": "The requested structured response schema is invalid.",
    AI_AUTH_FAILED: "AI provider authentication failed. Check server API credentials.",
    AI_MODEL_UNAVAILABLE: "The configured AI model is unavailable or not found.",
    AI_RATE_LIMITED: "The AI provider is rate limiting requests. Please retry later.",
    AI_PROVIDER_UNAVAILABLE: "The AI provider could not be reached or is unavailable.",
    AI_PROVIDER_REJECTED: "The AI provider rejected this request. Check server configuration.",
    AI_TIMEOUT: "The AI provider took too long to respond.",
    AI_INVALID_OUTPUT: "The AI provider did not return valid structured teaching content.",
  };
  const retryMessage =
    code === "AI_RATE_LIMITED" && result.retryAfterSeconds
      ? `The AI provider is rate limiting requests. Retry available in ${result.retryAfterSeconds} seconds.`
      : null;

  return {
    code:
      code === "no-key"
        ? "AI_NOT_CONFIGURED"
        : code === "no-model"
          ? "AI_MODEL_NOT_CONFIGURED"
          : code,
    message:
      retryMessage ||
      messages[code] ||
      "The AI provider could not generate the requested content.",
    status: result.status || (code === "AI_RATE_LIMITED" ? 429 : code === "AI_INVALID_OUTPUT" ? 502 : 503),
    retryAfterSeconds: result.retryAfterSeconds,
  };
}
