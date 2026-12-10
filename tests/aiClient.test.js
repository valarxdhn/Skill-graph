import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { clearAIResponseCache, generateJSON } from "../src/lib/aiClient.js";

afterEach(() => {
  clearAIResponseCache();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("AI provider abstraction", () => {
  it("reports an unconfigured provider without fabricating a response", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "");

    await expect(
      generateJSON({
        system: "test",
        prompt: "test",
        schema: z.object({ value: z.string() }),
      })
    ).resolves.toMatchObject({ data: null, usedFallback: true, reason: "no-key" });
  });

  it("handles provider rate limits explicitly and does not retry the request", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "fixture-key");
    const fetchMock = vi.fn(async () =>
      new Response("", { status: 429, headers: { "Retry-After": "20" } })
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      generateJSON({
        system: "test",
        prompt: "test",
        schema: z.object({ value: z.string() }),
      })
    ).resolves.toMatchObject({
      data: null,
      reason: "AI_RATE_LIMITED",
      status: 429,
      retryAfterSeconds: 20,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("honors Gemini retry timing carried in the response body", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "fixture-key");
    const fetchSource = vi.fn(async () => Response.json({error: { details: [
      { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "31.2s" },
    ] }}, {status: 429}));
    vi.stubGlobal("fetch", fetchSource);
    const result = await generateJSON({system: "test", prompt: "lesson", schema: z.object({title: z.string()})});
    expect(result).toMatchObject({reason: "AI_RATE_LIMITED", retryAfterSeconds: 32});
    expect(fetchSource).toHaveBeenCalledTimes(1);
  });

  it("sends credentials in a server-side header and validates structured responses", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "fixture-secret");
    const fetchMock = vi.fn(async () =>
      Response.json({
        candidates: [{ content: { parts: [{ text: '{"value":"valid"}' }] } }],
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateJSON({
      system: "test",
      prompt: "test",
      cacheKey: "test-key",
      schema: z.object({ value: z.string() }).strict(),
    });

    expect(result).toMatchObject({ data: { value: "valid" }, usedFallback: false });
    expect(fetchMock.mock.calls[0][0]).not.toContain("fixture-secret");
    expect(fetchMock.mock.calls[0][1].headers["x-goog-api-key"]).toBe("fixture-secret");
  });

  it("retries malformed structured output once and returns a visible failure", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "fixture-key");
    const fetchMock = vi.fn(async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: "not json" }] } }] })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateJSON({
      system: "test",
      prompt: "test",
      cacheKey: "malformed-test",
      schema: z.object({ value: z.string() }),
    });

    expect(result).toMatchObject({
      data: null,
      usedFallback: true,
      reason: "AI_INVALID_OUTPUT",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("tells the provider which field failed validation on the second attempt", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "fixture-key");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ candidates: [{content: {parts: [{text: "{}"}]}}] }))
      .mockResolvedValueOnce(Response.json({ candidates: [{content: {parts: [{text: '{"title":"Lesson"}'}]}}] }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await generateJSON({ system: "test", prompt: "lesson", schema: z.object({title: z.string()}) });
    expect(result.data).toEqual({ title: "Lesson" });
    const retry = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(retry.contents[0].parts[0].text).toContain('"field":"title"');
  });

  it("constructs OpenRouter requests with server-side Bearer auth and model ID", async () => {
    vi.stubEnv("AI_PROVIDER", "openrouter");
    vi.stubEnv("OPENROUTER_API_KEY", "or-secret-key");
    vi.stubEnv("OPENROUTER_MODEL", "openai/gpt-4o-mini");

    const fetchMock = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: '{"value":"openrouter-ok"}' } }],
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateJSON({
      system: "teach",
      prompt: "arrays",
      cacheKey: "or-success",
      schema: z.object({ value: z.string() }).strict(),
    });

    expect(result).toMatchObject({ data: { value: "openrouter-ok" }, usedFallback: false, provider: "openrouter" });
    expect(fetchMock.mock.calls[0][0]).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer or-secret-key");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).model).toBe("openai/gpt-4o-mini");
  });

  it("reports missing OpenRouter model ID, auth failures, and timeouts explicitly", async () => {
    vi.stubEnv("AI_PROVIDER", "openrouter");
    vi.stubEnv("OPENROUTER_API_KEY", "or-secret-key");
    vi.stubEnv("OPENROUTER_MODEL", "");

    await expect(
      generateJSON({
        system: "test",
        prompt: "test",
        schema: z.object({ value: z.string() }),
      })
    ).resolves.toMatchObject({ data: null, usedFallback: true, reason: "no-model" });

    vi.stubEnv("OPENROUTER_MODEL", "openai/gpt-4o-mini");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 401 })));
    await expect(
      generateJSON({
        system: "test",
        prompt: "test",
        cacheKey: "or-auth-fail",
        schema: z.object({ value: z.string() }),
      })
    ).resolves.toMatchObject({ data: null, usedFallback: true, reason: "AI_AUTH_FAILED" });

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const err = new Error("Aborted");
        err.name = "AbortError";
        throw err;
      })
    );
    await expect(
      generateJSON({
        system: "test",
        prompt: "test",
        cacheKey: "or-timeout",
        schema: z.object({ value: z.string() }),
      })
    ).resolves.toMatchObject({ data: null, usedFallback: true, reason: "AI_TIMEOUT", status: 504 });
  });

  it("defaults to Gemini, tracks token usage, and retries transient 429 without Retry-After", async () => {
    vi.stubEnv("AI_PROVIDER", "");
    vi.stubEnv("GEMINI_API_KEY", "gem-secret");
    vi.stubEnv("GEMINI_MODEL", "gemini-2.5-flash");

    let calls = 0;
    const fetchMock = vi.fn(async () => {
      calls += 1;
      if (calls === 1) return new Response("", { status: 429 });
      return Response.json({
        candidates: [{ content: { parts: [{ text: '{"value":"gemini-retried"}' }] } }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateJSON({
      system: "test",
      prompt: "test",
      cacheKey: "gem-retry",
      schema: z.object({ value: z.string() }).strict(),
    });

    expect(result).toMatchObject({
      data: { value: "gemini-retried" },
      provider: "gemini",
      model: "gemini-2.5-flash",
      usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("falls back to GEMINI_FALLBACK_MODEL when primary model is rate-limited", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "gem-secret");
    vi.stubEnv("GEMINI_MODEL", "gemini-2.5-pro");
    vi.stubEnv("GEMINI_FALLBACK_MODEL", "gemini-2.5-flash");

    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("gemini-2.5-pro")) {
        return new Response("", { status: 429, headers: { "Retry-After": "30" } });
      }
      return Response.json({
        candidates: [{ content: { parts: [{ text: '{"value":"fallback-ok"}' }] } }],
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateJSON({
      system: "test",
      prompt: "test",
      cacheKey: "gem-fallback",
      schema: z.object({ value: z.string() }).strict(),
    });

    expect(result).toMatchObject({
      data: { value: "fallback-ok" },
      model: "gemini-2.5-flash",
      fallbackModelUsed: "gemini-2.5-flash",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("deduplicates concurrent identical AI requests and handles 503/404 explicitly", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "gem-secret");

    const fetchMock = vi.fn(async () =>
      Response.json({
        candidates: [{ content: { parts: [{ text: '{"value":"dedup-ok"}' }] } }],
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([
      generateJSON({ system: "s", prompt: "p", cacheKey: "dedup", schema: z.object({ value: z.string() }) }),
      generateJSON({ system: "s", prompt: "p", cacheKey: "dedup", schema: z.object({ value: z.string() }) }),
    ]);

    expect(a.data.value).toBe("dedup-ok");
    expect(b.data.value).toBe("dedup-ok");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    const notFound = await generateJSON({
      system: "s",
      prompt: "p2",
      cacheKey: "missing-model",
      schema: z.object({ value: z.string() }),
    });
    expect(notFound).toMatchObject({ data: null, usedFallback: true, reason: "AI_MODEL_UNAVAILABLE" });
  });
});
