import { createHash } from "node:crypto";

const responseCache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_LIMIT = 100;

export class AIProviderError extends Error {
  constructor(code, message, { status = 503, retryAfterSeconds = null } = {}) {
    super(message);
    this.name = "AIProviderError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function stripJsonFences(text) {
  return String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function getRetryAfter(response) {
  const header = response.headers.get("retry-after");
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(1, Math.min(3600, seconds));
  const retryAt = Date.parse(header);
  return Number.isNaN(retryAt)
    ? null
    : Math.max(1, Math.min(3600, Math.ceil((retryAt - Date.now()) / 1000)));
}

async function providerResponse(response, provider) {
  if (response.ok) return response;
  if (response.status === 429) {
    throw new AIProviderError(
      "AI_RATE_LIMITED",
      `${provider} is rate limiting requests. Please retry later.`,
      {
        status: 429,
        retryAfterSeconds: getRetryAfter(response),
      }
    );
  }
  if (response.status >= 500) {
    throw new AIProviderError(
      "AI_PROVIDER_UNAVAILABLE",
      `${provider} is temporarily unavailable.`,
      { status: 503 }
    );
  }
  throw new AIProviderError(
    "AI_PROVIDER_REJECTED",
    `${provider} rejected the request. Check the provider configuration.`,
    { status: 502 }
  );
}

export const AI_TASKS = [
  "knowledge_summarization",
  "lesson_generation",
  "teaching_conversation",
  "semantic_evaluation",
  "misconception_detection",
  "visualization_generation",
  "practice_generation",
  "general",
];

function resolveModelForTask(provider, task = "general") {
  const taskEnvMap = {
    lesson_generation: process.env.AI_MODEL_LESSON,
    semantic_evaluation: process.env.AI_MODEL_EVALUATION,
    misconception_detection: process.env.AI_MODEL_EVALUATION,
    knowledge_summarization: process.env.AI_MODEL_SUMMARIZATION,
    visualization_generation: process.env.AI_MODEL_VISUALIZATION,
  };
  if (taskEnvMap[task]) return taskEnvMap[task];
  if (provider === "gemini") return process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (provider === "openai") return process.env.OPENAI_MODEL || "gpt-4o-mini";
  return process.env.OLLAMA_MODEL || "llama3.1";
}

export function checkProviderAvailability(task = "general") {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (!["gemini", "openai", "ollama"].includes(provider)) {
    return { configured: false, provider, model: null, reason: "invalid-provider" };
  }
  const hasKey =
    provider === "openai"
      ? Boolean(process.env.OPENAI_API_KEY)
      : provider === "gemini"
        ? Boolean(process.env.GEMINI_API_KEY)
        : true;
  return {
    configured: hasKey,
    provider,
    model: resolveModelForTask(provider, task),
    reason: hasKey ? null : "no-key",
  };
}

async function callProvider(provider, apiKey, model, system, prompt, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === "openai") {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: model || "gpt-4o-mini",
          messages: [
            { role: "system", content: `${system}\nReturn only valid JSON.` },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });
      await providerResponse(response, "OpenAI");
      const payload = await response.json();
      return payload?.choices?.[0]?.message?.content || "";
    }

    if (provider === "ollama") {
      const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
      const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model || "llama3.1",
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
          format: "json",
          stream: false,
        }),
        signal: controller.signal,
      });
      await providerResponse(response, "Ollama");
      const payload = await response.json();
      return payload?.message?.content || "";
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || "gemini-2.5-flash")}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: controller.signal,
      }
    );
    await providerResponse(response, "Gemini");
    const payload = await response.json();
    return payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("") || "";
  } catch (error) {
    if (error instanceof AIProviderError) throw error;
    if (error?.name === "AbortError") {
      throw new AIProviderError("AI_TIMEOUT", "The AI provider timed out.", { status: 504 });
    }
    throw new AIProviderError(
      "AI_PROVIDER_UNAVAILABLE",
      "The AI provider could not be reached.",
      { status: 503 }
    );
  } finally {
    clearTimeout(timeout);
  }
}

function cacheKeyFor(provider, value) {
  return createHash("sha256").update(`${provider}:${value}`).digest("hex");
}

function rememberResponse(key, data) {
  responseCache.delete(key);
  responseCache.set(key, { data, cachedAt: Date.now() });
  while (responseCache.size > CACHE_LIMIT) {
    responseCache.delete(responseCache.keys().next().value);
  }
}

/**
 * Generate provider output validated by a Zod schema.
 * The cache key is hashed so prompts and learner input are not retained as Map keys.
 */
export async function generateJSON({
  system,
  prompt,
  schema,
  cacheKey,
  task = "general",
  timeoutMs = 15000,
}) {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (!["gemini", "openai", "ollama"].includes(provider)) {
    return { data: null, usedFallback: true, reason: "invalid-provider" };
  }
  if (!schema || typeof schema.safeParse !== "function") {
    return { data: null, usedFallback: true, reason: "invalid-schema" };
  }

  const apiKey =
    provider === "openai"
      ? process.env.OPENAI_API_KEY
      : provider === "gemini"
        ? process.env.GEMINI_API_KEY
        : "local";
  if (!apiKey) {
    return { data: null, usedFallback: true, reason: "no-key" };
  }

  const model = resolveModelForTask(provider, task);
  const cacheInput = cacheKey || `${task}:${system}:${prompt}`;
  const key = cacheKeyFor(`${provider}:${model}`, cacheInput);
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return { data: cached.data, usedFallback: false, cached: true, provider, model };
  }
  if (cached) responseCache.delete(key);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let raw;
    try {
      raw = await callProvider(provider, apiKey, model, system, prompt, timeoutMs);
    } catch (error) {
      return {
        data: null,
        usedFallback: true,
        reason: error.code,
        status: error.status,
        retryAfterSeconds: error.retryAfterSeconds,
      };
    }

    let parsed;
    try {
      parsed = JSON.parse(stripJsonFences(raw));
    } catch {
      continue;
    }
    const result = schema.safeParse(parsed);
    if (!result.success) continue;

    rememberResponse(key, result.data);
    return { data: result.data, usedFallback: false, cached: false, provider, model };
  }

  return { data: null, usedFallback: true, reason: "AI_INVALID_OUTPUT", status: 502 };
}

export function clearAIResponseCache() {
  responseCache.clear();
}
