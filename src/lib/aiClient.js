import { createHash } from "node:crypto";

const responseCache = new Map();
const inFlightRequests = new Map();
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
  const trimmed = String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function getRetryAfter(response) {
  const header = response.headers?.get?.("retry-after");
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(1, Math.min(3600, seconds));
  const retryAt = Date.parse(header);
  return Number.isNaN(retryAt)
    ? null
    : Math.max(1, Math.min(3600, Math.ceil((retryAt - Date.now()) / 1000)));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function providerResponse(response, provider) {
  if (response.ok) return response;
  if (response.status === 401 || response.status === 403) {
    throw new AIProviderError(
      "AI_AUTH_FAILED",
      `${provider} authentication failed. Check server API credentials.`,
      { status: 502 }
    );
  }
  if (response.status === 404) {
    throw new AIProviderError(
      "AI_MODEL_UNAVAILABLE",
      `${provider} model was not found or is unavailable.`,
      { status: 502 }
    );
  }
  if (response.status === 429) {
    let retryAfterSeconds = getRetryAfter(response);
    if (provider === "Gemini" && retryAfterSeconds === null) {
      const payload = await response.json().catch(() => null);
      const details = payload?.error?.details;
      const retry = Array.isArray(details) && details.find(item => item?.["@type"] === "type.googleapis.com/google.rpc.RetryInfo");
      if (/^\d+(?:\.\d+)?s$/.test(retry?.retryDelay || "")) {
        retryAfterSeconds = Math.max(1, Math.ceil(parseFloat(retry.retryDelay)));
      }
    }
    throw new AIProviderError(
      "AI_RATE_LIMITED",
      `${provider} is rate limiting requests. Please retry later.`,
      {
        status: 429,
        retryAfterSeconds,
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
  if (provider === "openrouter") return process.env.OPENROUTER_MODEL || null;
  if (provider === "gemini") return process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (provider === "groq") return process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  if (provider === "openai") return process.env.OPENAI_MODEL || "gpt-4o-mini";
  return process.env.OLLAMA_MODEL || "llama3.1";
}

function resolveFallbackModel(provider, primaryModel) {
  const candidate =
    provider === "gemini"
      ? process.env.GEMINI_FALLBACK_MODEL
      : provider === "openrouter"
        ? process.env.OPENROUTER_FALLBACK_MODEL
        : provider === "openai"
          ? process.env.OPENAI_FALLBACK_MODEL
          : null;
  if (!candidate || candidate === primaryModel) return null;
  return candidate;
}

function getApiKeyForProvider(provider) {
  if (provider === "openrouter") return process.env.OPENROUTER_API_KEY;
  if (provider === "groq") return process.env.GROQ_API_KEY;
  if (provider === "openai") return process.env.OPENAI_API_KEY;
  if (provider === "gemini") return process.env.GEMINI_API_KEY;
  return "local";
}

export function checkProviderAvailability(task = "general") {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (!["gemini", "openai", "ollama", "openrouter", "groq"].includes(provider)) {
    return { configured: false, provider, model: null, reason: "invalid-provider" };
  }
  const hasKey = Boolean(getApiKeyForProvider(provider));
  const model = resolveModelForTask(provider, task);
  const reason = !hasKey ? "no-key" : !model ? "no-model" : null;
  return {
    configured: hasKey && Boolean(model),
    provider,
    model,
    reason,
  };
}

function maxTokensForTask(task) {
  return ["lesson_generation", "visualization_generation", "practice_generation", "semantic_evaluation"].includes(task) ? 4096 : 1024;
}

async function callProvider(provider, apiKey, model, system, prompt, timeoutMs, maxTokens) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === "openrouter") {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
          "X-Title": "SkillGraph",
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: `${system}\nReturn only valid JSON.` },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });
      await providerResponse(response, "OpenRouter");
      const payload = await response.json();
      return {
        text: payload?.choices?.[0]?.message?.content || "",
        usage: payload?.usage || null,
      };
    }

    if (provider === "openai" || provider === "groq") {
      const endpoint = provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions";
      const response = await fetch(endpoint, {
        redirect: "error",
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: model || "gpt-4o-mini",
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: `${system}\nReturn only valid JSON.` },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });
      await providerResponse(response, provider === "groq" ? "Groq" : "OpenAI");
      const payload = await response.json();
      return {
        text: payload?.choices?.[0]?.message?.content || "",
        usage: payload?.usage || null,
      };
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
      return {
        text: payload?.message?.content || "",
        usage: null,
      };
    }

    // Native Google Gemini API (x-goog-api-key header, never OAuth Bearer)
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || "gemini-3.5-flash-lite")}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            maxOutputTokens: maxTokens,
          },
        }),
        signal: controller.signal,
      }
    );
    await providerResponse(response, "Gemini");
    const payload = await response.json();
    const text =
      payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("") || "";
    const usage = payload?.usageMetadata
      ? {
          promptTokens: payload.usageMetadata.promptTokenCount ?? null,
          completionTokens: payload.usageMetadata.candidatesTokenCount ?? null,
          totalTokens: payload.usageMetadata.totalTokenCount ?? null,
        }
      : null;
    return { text, usage };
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

async function executeWithModel({ provider, apiKey, model, system, prompt, schema, timeoutMs, maxTokens }) {
  let requestPrompt = prompt;
  let transientRetries = 0;
  const maxTransientRetries = 2;

  for (let jsonAttempt = 0; jsonAttempt < 2; ) {
    let response;
    try {
      response = await callProvider(provider, apiKey, model, system, requestPrompt, timeoutMs, maxTokens);
    } catch (error) {
      const isTransient =
        (error.code === "AI_RATE_LIMITED" &&
          (error.retryAfterSeconds === null || error.retryAfterSeconds <= 2)) ||
        error.code === "AI_PROVIDER_UNAVAILABLE";

      if (isTransient && transientRetries < maxTransientRetries) {
        transientRetries += 1;
        const baseWait = error.retryAfterSeconds ? error.retryAfterSeconds * 1000 : 250 * 2 ** (transientRetries - 1);
        const jitter = Math.floor(Math.random() * 150);
        await sleep(Math.min(2500, baseWait + jitter));
        continue;
      }
      return {
        ok: false,
        reason: error.code,
        status: error.status,
        retryAfterSeconds: error.retryAfterSeconds ?? null,
      };
    }

    jsonAttempt += 1;
    let parsed;
    try {
      parsed = JSON.parse(stripJsonFences(response.text));
    } catch {
      requestPrompt = prompt + "\nThe last response was incomplete or malformed. Generate a shorter, complete JSON object.";
      continue;
    }
    const result = schema.safeParse(parsed);
    if (!result.success) {
      const issues = result.error.issues.slice(0, 6).map(issue => ({
        field: issue.path.join(".").slice(0, 80), violation: issue.code, detail: issue.message.slice(0, 240),
      }));
      requestPrompt = prompt + "\nGenerate the complete response again following the original schema. Validation errors: " + JSON.stringify(issues);
      continue;
    }

    return { ok: true, data: result.data, usage: response.usage };
  }

  return { ok: false, reason: "AI_INVALID_OUTPUT", status: 502, retryAfterSeconds: null };
}

/**
 * Generate provider output validated by a Zod schema.
 * Deduplicates concurrent identical requests and caches validated responses by SHA-256 key.
 */
export async function generateJSON({
  system,
  prompt,
  schema,
  cacheKey,
  cacheResponse = true,
  task = "general",
  timeoutMs = 30000,
}) {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (!["gemini", "openai", "ollama", "openrouter", "groq"].includes(provider)) {
    return { data: null, usedFallback: true, reason: "invalid-provider" };
  }
  if (!schema || typeof schema.safeParse !== "function") {
    return { data: null, usedFallback: true, reason: "invalid-schema" };
  }

  const apiKey = getApiKeyForProvider(provider);
  if (!apiKey) {
    return { data: null, usedFallback: true, reason: "no-key" };
  }

  const model = resolveModelForTask(provider, task);
  if (!model) {
    return { data: null, usedFallback: true, reason: "no-model" };
  }

  const cacheInput = cacheKey || `${task}:${system}:${prompt}`;
  const key = cacheKeyFor(`${provider}:${model}`, cacheInput);
  const cached = cacheResponse ? responseCache.get(key) : null;
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return { data: cached.data, usedFallback: false, cached: true, provider, model };
  }
  if (cached) responseCache.delete(key);

  if (cacheResponse && inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const maxTokens = maxTokensForTask(task);
  const pending = (async () => {
    const primary = await executeWithModel({
      provider,
      apiKey,
      model,
      system,
      prompt,
      schema,
      timeoutMs,
      maxTokens,
    });

    if (primary.ok) {
      if (cacheResponse) rememberResponse(key, primary.data);
      return {
        data: primary.data,
        usedFallback: false,
        cached: false,
        provider,
        model,
        usage: primary.usage,
      };
    }

    const fallbackModel = resolveFallbackModel(provider, model);
    if (
      fallbackModel &&
      ["AI_RATE_LIMITED", "AI_PROVIDER_UNAVAILABLE", "AI_MODEL_UNAVAILABLE"].includes(primary.reason)
    ) {
      const secondary = await executeWithModel({
        provider,
        apiKey,
        model: fallbackModel,
        system,
        prompt,
        schema,
        timeoutMs,
        maxTokens,
      });
      if (secondary.ok) {
        if (cacheResponse) rememberResponse(key, secondary.data);
        return {
          data: secondary.data,
          usedFallback: false,
          cached: false,
          provider,
          model: fallbackModel,
          fallbackModelUsed: fallbackModel,
          usage: secondary.usage,
        };
      }
      return {
        data: null,
        usedFallback: true,
        reason: secondary.reason,
        status: secondary.status,
        retryAfterSeconds: secondary.retryAfterSeconds,
      };
    }

    return {
      data: null,
      usedFallback: true,
      reason: primary.reason,
      status: primary.status,
      retryAfterSeconds: primary.retryAfterSeconds,
    };
  })();

  if (!cacheResponse) return pending;
  inFlightRequests.set(key, pending);
  try {
    return await pending;
  } finally {
    inFlightRequests.delete(key);
  }
}

export function clearAIResponseCache() {
  responseCache.clear();
  inFlightRequests.clear();
}
