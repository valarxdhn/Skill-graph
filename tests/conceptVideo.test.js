import { afterEach, describe, expect, it, vi } from "vitest";
import { clearRequestLimits } from "../src/lib/requestLimiter.js";
import { buildMicroConceptVideoPrompt } from "../src/lib/video/conceptPromptGenerator.js";
import { clearVideoCacheAndJobs } from "../src/lib/video/omniVideoClient.js";
import { POST as videoPost } from "../src/app/api/teach/video/route.js";
import { GET as videoGet } from "../src/app/api/teach/video/[jobId]/route.js";

afterEach(() => {
  clearVideoCacheAndJobs();
  clearRequestLimits();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("AI micro-concept video generator (Gemini Omni)", () => {
  it("builds dynamic focused prompts for any micro-concept", () => {
    const prompt = buildMicroConceptVideoPrompt({
      subject: "Data Structures",
      lessonTitle: "Hash Tables",
      conceptTitle: "Collision Resolution by Chaining",
      conceptExplanation: "Each bucket stores a linked list of entries that hash to the same index.",
      learnerLevel: "beginner",
    });

    expect(prompt).toContain("Collision Resolution by Chaining");
    expect(prompt).toContain("Hash Tables");
    expect(prompt).toContain("6-second");
  });

  it("returns 503 AI_NOT_CONFIGURED when GEMINI_API_KEY is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await videoPost(
      new Request("http://localhost/api/teach/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: "Algorithms",
          lessonTitle: "Binary Search",
          conceptTitle: "Finding the middle element",
          conceptExplanation: "The middle index divides the sorted array into two equal halves.",
          learnerLevel: "beginner",
        }),
      })
    );
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.error.code).toBe("AI_NOT_CONFIGURED");
  });

  it("generates, caches, streams MP4, and supports regeneration with mocked Gemini Omni", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-omni-key");
    const fakeMp4 = Buffer.from("ftypmp42-mock-video-bytes").toString("base64");
    const fetchMock = vi.fn(async () =>
      Response.json({
        id: "v1_test_interaction",
        status: "completed",
        model: "gemini-omni-1.2-flash",
        steps: [
          {
            type: "model_output",
            content: [{ type: "video", mime_type: "video/mp4", data: fakeMp4 }],
          },
        ],
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const payload = {
      subject: "Algorithms",
      lessonTitle: "Binary Search",
      conceptTitle: "Finding the middle element",
      conceptExplanation: "The middle index divides the sorted array into two halves.",
      learnerLevel: "beginner",
    };

    const startRes = await videoPost(
      new Request("http://localhost/api/teach/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    expect(startRes.status).toBe(202);
    const startJson = await startRes.json();
    const jobId = startJson.data.jobId;

    // Allow microtask promise chain to resolve
    await new Promise((r) => setTimeout(r, 20));

    const statusRes = await videoGet(
      new Request(`http://localhost/api/teach/video/${jobId}?mode=status`),
      { params: Promise.resolve({ jobId }) }
    );
    expect(statusRes.status).toBe(200);
    const statusJson = await statusRes.json();
    expect(statusJson.data.status).toBe("completed");

    const streamRes = await videoGet(
      new Request(`http://localhost/api/teach/video/${jobId}`),
      { params: Promise.resolve({ jobId }) }
    );
    expect(streamRes.status).toBe(200);
    expect(streamRes.headers.get("Content-Type")).toBe("video/mp4");

    // Second request for same concept uses cache without calling fetch again
    const cachedRes = await videoPost(
      new Request("http://localhost/api/teach/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    expect(cachedRes.status).toBe(200);
    const cachedJson = await cachedRes.json();
    expect(cachedJson.data.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Regenerate bypasses cache
    const regenRes = await videoPost(
      new Request("http://localhost/api/teach/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, regenerate: true }),
      })
    );
    expect(regenRes.status).toBe(202);
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("records API failure cleanly without crashing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-omni-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403 })));

    const startRes = await videoPost(
      new Request("http://localhost/api/teach/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: "Web",
          lessonTitle: "Closures",
          conceptTitle: "Outer scope capture",
          conceptExplanation: "Inner functions retain access to outer lexical scope variables.",
          learnerLevel: "beginner",
        }),
      })
    );
    const startJson = await startRes.json();
    await new Promise((r) => setTimeout(r, 20));

    const statusRes = await videoGet(
      new Request(`http://localhost/api/teach/video/${startJson.data.jobId}?mode=status`),
      { params: Promise.resolve({ jobId: startJson.data.jobId }) }
    );
    const statusJson = await statusRes.json();
    expect(statusJson.data.status).toBe("failed");
    expect(statusJson.data.error.code).toBe("VIDEO_PERMISSION_DENIED");
  });
});
