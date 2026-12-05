import { MAX_RESPONSE_BYTES } from "./contentExtractor.js";
import { waitForHostSlot } from "./sourceCache.js";

export class KnowledgeSourceError extends Error {
  constructor(code, message, { status = 502, retryAfterSeconds = null } = {}) {
    super(message);
    this.name = "KnowledgeSourceError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export async function readBoundedBody(response, maxBytes = MAX_RESPONSE_BYTES) {
  if (!response.body?.getReader) {
    const body = await response.text();
    if (body.length > maxBytes) {
      throw new KnowledgeSourceError(
        "SOURCE_TOO_LARGE",
        "The documentation page exceeded the retrieval size limit."
      );
    }
    return body;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new KnowledgeSourceError(
        "SOURCE_TOO_LARGE",
        "The documentation page exceeded the retrieval size limit."
      );
    }
    body += decoder.decode(value, { stream: true });
  }
  body += decoder.decode();
  return body;
}

export function getRetryAfterSeconds(response) {
  const header = response.headers?.get?.("retry-after");
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(1, Math.min(3600, seconds));
  const retryAt = Date.parse(header);
  return Number.isNaN(retryAt)
    ? null
    : Math.max(1, Math.min(3600, Math.ceil((retryAt - Date.now()) / 1000)));
}

export async function fetchAllowlisted(url, { timeoutMs = 10000, headers = {} } = {}) {
  const target = new URL(url);
  await waitForHostSlot(target.host);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(target.toString(), {
      headers: {
        Accept: "text/html,application/json,text/plain",
        "User-Agent": "SkillGraph-Learning-Platform/1.0",
        ...headers,
      },
      signal: controller.signal,
    });
    if (response.status === 429) {
      throw new KnowledgeSourceError(
        "SOURCE_RATE_LIMITED",
        "The documentation source is rate limiting requests. Please retry later.",
        { status: 429, retryAfterSeconds: getRetryAfterSeconds(response) }
      );
    }
    if (!response.ok) {
      throw new KnowledgeSourceError(
        "SOURCE_UNAVAILABLE",
        `Documentation source returned ${response.status}.`,
        { status: 502 }
      );
    }
    return await readBoundedBody(response);
  } catch (error) {
    if (error instanceof KnowledgeSourceError) throw error;
    if (error?.name === "AbortError") {
      throw new KnowledgeSourceError("SOURCE_TIMEOUT", "The documentation source timed out.", {
        status: 504,
      });
    }
    throw new KnowledgeSourceError("SOURCE_UNAVAILABLE", "The documentation source could not be reached.", {
      status: 502,
    });
  } finally {
    clearTimeout(timeout);
  }
}
