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
});
