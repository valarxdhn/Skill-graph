import { createHash, randomUUID } from "node:crypto";
import { buildMicroConceptVideoPrompt } from "./conceptPromptGenerator.js";

const DEFAULT_VIDEO_MODEL = "gemini-omni-1.2-flash";
const INTERACTIONS_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const VIDEO_CACHE_TTL_MS = 60 * 60 * 1000;
const VIDEO_CACHE_LIMIT = 20;
const JOB_TTL_MS = 60 * 60 * 1000;
const JOB_LIMIT = 40;

const globalStore =
  globalThis.__skillgraphVideoStore ||
  (globalThis.__skillgraphVideoStore = {
    videoCache: new Map(),
    videoJobs: new Map(),
    inFlightByCacheKey: new Map(),
  });

const { videoCache, videoJobs, inFlightByCacheKey } = globalStore;

export class OmniVideoError extends Error {
  constructor(code, message, { status = 502, retryAfterSeconds = null } = {}) {
    super(message);
    this.name = "OmniVideoError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function buildCacheKey(input, model) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        model,
        subject: input.subject || "",
        lessonTitle: input.lessonTitle || "",
        conceptTitle: input.conceptTitle,
        conceptExplanation: input.conceptExplanation,
        learnerLevel: input.learnerLevel || "beginner",
      })
    )
    .digest("hex");
}

function rememberVideo(cacheKey, entry) {
  videoCache.delete(cacheKey);
  videoCache.set(cacheKey, { ...entry, cachedAt: Date.now() });
  while (videoCache.size > VIDEO_CACHE_LIMIT) {
    videoCache.delete(videoCache.keys().next().value);
  }
}

function rememberJob(job) {
  videoJobs.delete(job.jobId);
  videoJobs.set(job.jobId, job);
  while (videoJobs.size > JOB_LIMIT) {
    videoJobs.delete(videoJobs.keys().next().value);
  }
}

export function getVideoJob(jobId) {
  const job = videoJobs.get(jobId);
  if (!job) return null;
  if (Date.now() - job.createdAt > JOB_TTL_MS) {
    videoJobs.delete(jobId);
    return null;
  }
  return job;
}

export function clearVideoCacheAndJobs() {
  videoCache.clear();
  videoJobs.clear();
  inFlightByCacheKey.clear();
}

function extractVideoFromInteraction(payload) {
  const steps = Array.isArray(payload?.steps) ? payload.steps : [];
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const step = steps[i];
    if (step?.type !== "model_output") continue;
    const contents = Array.isArray(step.content) ? step.content : [];
    for (const item of contents) {
      if (item?.type === "video" && item?.data) {
        return {
          mimeType: item.mime_type || "video/mp4",
          buffer: Buffer.from(item.data, "base64"),
        };
      }
    }
  }
  if (payload?.output_video?.data) {
    return {
      mimeType: payload.output_video.mime_type || "video/mp4",
      buffer: Buffer.from(payload.output_video.data, "base64"),
    };
  }
  return null;
}

function mapHttpError(status, headers) {
  if (status === 401 || status === 403) {
    return new OmniVideoError(
      "VIDEO_PERMISSION_DENIED",
      "Gemini Omni access was denied. Check API key permissions or billing.",
      { status: 502 }
    );
  }
  if (status === 404) {
    return new OmniVideoError(
      "VIDEO_MODEL_UNAVAILABLE",
      "The configured Gemini Omni video model is unavailable or not found.",
      { status: 502 }
    );
  }
  if (status === 429) {
    const rawRetry = headers?.get?.("retry-after");
    const retryAfter = rawRetry && Number.isFinite(Number(rawRetry)) ? Number(rawRetry) : null;
    return new OmniVideoError(
      "VIDEO_RATE_LIMITED",
      "Gemini Omni is rate limiting video requests. Please retry later.",
      { status: 429, retryAfterSeconds: retryAfter }
    );
  }
  if (status >= 500) {
    return new OmniVideoError(
      "VIDEO_PROVIDER_UNAVAILABLE",
      "Gemini Omni video service is temporarily unavailable.",
      { status: 503 }
    );
  }
  return new OmniVideoError(
    "VIDEO_GENERATION_FAILED",
    "Gemini Omni rejected the video generation request.",
    { status: 502 }
  );
}

async function callOmniInteractions({ apiKey, model, prompt, timeoutMs = 180000 }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const createRes = await fetch(INTERACTIONS_BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        model,
        input: prompt,
      }),
      signal: controller.signal,
    });

    if (!createRes.ok) {
      throw mapHttpError(createRes.status, createRes.headers);
    }

    let payload = await createRes.json();
    let polls = 0;
    while (
      payload?.id &&
      payload?.status &&
      !["completed", "failed", "cancelled"].includes(payload.status) &&
      polls < 30
    ) {
      polls += 1;
      await new Promise((r) => setTimeout(r, 3000));
      const pollRes = await fetch(`${INTERACTIONS_BASE_URL}/${encodeURIComponent(payload.id)}`, {
        headers: { "x-goog-api-key": apiKey },
        signal: controller.signal,
      });
      if (!pollRes.ok) {
        throw mapHttpError(pollRes.status, pollRes.headers);
      }
      payload = await pollRes.json();
    }

    if (payload?.status === "failed" || payload?.status === "cancelled") {
      throw new OmniVideoError("VIDEO_GENERATION_FAILED", "Gemini Omni could not complete this video.", {
        status: 502,
      });
    }

    const video = extractVideoFromInteraction(payload);
    if (!video || !video.buffer?.length) {
      throw new OmniVideoError("VIDEO_OUTPUT_MISSING", "Gemini Omni completed without returning video data.", {
        status: 502,
      });
    }

    return {
      interactionId: payload?.id || null,
      mimeType: video.mimeType,
      buffer: video.buffer,
    };
  } catch (error) {
    if (error instanceof OmniVideoError) throw error;
    if (error?.name === "AbortError") {
      throw new OmniVideoError("VIDEO_TIMEOUT", "Video generation timed out. Please retry.", {
        status: 504,
      });
    }
    throw new OmniVideoError("VIDEO_PROVIDER_UNAVAILABLE", "Could not reach Gemini Omni video service.", {
      status: 503,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function startConceptVideoJob(input, { regenerate = false, timeoutMs = 180000 } = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new OmniVideoError("AI_NOT_CONFIGURED", "No server-side GEMINI_API_KEY is configured.", {
      status: 503,
    });
  }

  const model = process.env.GEMINI_VIDEO_MODEL || DEFAULT_VIDEO_MODEL;
  const cacheKey = buildCacheKey(input, model);
  const prompt = buildMicroConceptVideoPrompt(input);

  if (!regenerate) {
    const cached = videoCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < VIDEO_CACHE_TTL_MS) {
      const jobId = randomUUID();
      const job = {
        jobId,
        cacheKey,
        status: "completed",
        cached: true,
        model,
        conceptTitle: input.conceptTitle,
        prompt: cached.prompt,
        mimeType: cached.mimeType,
        buffer: cached.buffer,
        error: null,
        createdAt: Date.now(),
      };
      rememberJob(job);
      return job;
    }

    if (inFlightByCacheKey.has(cacheKey)) {
      return inFlightByCacheKey.get(cacheKey);
    }
  }

  const jobId = randomUUID();
  const job = {
    jobId,
    cacheKey,
    status: "generating",
    cached: false,
    model,
    conceptTitle: input.conceptTitle,
    prompt,
    mimeType: "video/mp4",
    buffer: null,
    error: null,
    createdAt: Date.now(),
  };
  rememberJob(job);
  inFlightByCacheKey.set(cacheKey, job);

  callOmniInteractions({ apiKey, model, prompt, timeoutMs })
    .then((result) => {
      job.status = "completed";
      job.mimeType = result.mimeType;
      job.buffer = result.buffer;
      rememberVideo(cacheKey, {
        prompt,
        mimeType: result.mimeType,
        buffer: result.buffer,
      });
    })
    .catch((err) => {
      job.status = "failed";
      job.error = {
        code: err?.code || "VIDEO_GENERATION_FAILED",
        message: err?.message || "Could not generate concept video.",
        status: err?.status || 502,
        retryAfterSeconds: err?.retryAfterSeconds ?? null,
      };
    })
    .finally(() => {
      inFlightByCacheKey.delete(cacheKey);
    });

  return job;
}
