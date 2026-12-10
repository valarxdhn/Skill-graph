import { afterEach, describe, expect, it, vi } from "vitest";
import { getSubjectEntry, SUBJECT_SOURCE_REGISTRY } from "../src/lib/knowledge/subjectCatalog.js";
import { LearningSessionSchema, TeachingRequestSchema } from "../src/lib/schemas.js";
import {
  buildBinarySearchFrames,
  buildBubbleSortFrames,
} from "../src/lib/visualization/deterministicSteppers.js";

const mocks = vi.hoisted(() => ({
  generateJSON: vi.fn(),
  retrieveLearningSources: vi.fn(),
}));

vi.mock("../src/lib/aiClient.js", () => ({
  generateJSON: mocks.generateJSON,
}));
vi.mock("../src/lib/knowledgeSources.js", () => ({
  retrieveLearningSources: mocks.retrieveLearningSources,
}));

import { POST as chatPost } from "../src/app/api/teach/chat/route.js";

afterEach(() => {
  mocks.generateJSON.mockReset();
  mocks.retrieveLearningSources.mockReset();
});

describe("AI Tutor workspace features", () => {
  it("provides a 17-subject source registry with verified metadata", () => {
    expect(SUBJECT_SOURCE_REGISTRY.length).toBeGreaterThanOrEqual(17);
    const dsa = getSubjectEntry("dsa");
    expect(dsa.subject).toBe("Data Structures and Algorithms");
    expect(dsa.sources.length).toBeGreaterThan(0);
    expect(dsa.sources[0].url).toMatch(/^https:\/\//);
  });

  it("validates teaching modes and non-repetitive analogy avoidance in TeachingRequestSchema", () => {
    const parsed = TeachingRequestSchema.safeParse({
      topic: "JavaScript arrays",
      subject: "Data Structures and Algorithms",
      mode: "visual",
      avoidAnalogies: ["numbered storage boxes"],
      language: "javascript",
      learnerLevel: "beginner",
      knownConcepts: ["Variables"],
      history: [],
    });
    expect(parsed.success).toBe(true);
  });

  it("validates persisted learning session records", () => {
    const parsed = LearningSessionSchema.safeParse({
      id: "session-1",
      subject: "web-development",
      topic: "JavaScript arrays",
      title: "Introduction to Arrays",
      level: "beginner",
      bookmarked: true,
      usedAnalogies: ["Cinema seating"],
      savedExplanations: ["Arrays store ordered collections."],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:05:00.000Z",
    });
    expect(parsed.success).toBe(true);
  });

  it("answers follow-up questions with source attribution via POST /api/teach/chat", async () => {
    mocks.retrieveLearningSources.mockResolvedValue({
      sources: [{ title: "MDN Array", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array", excerpt: "JavaScript arrays are zero-indexed." }],
    });
    mocks.generateJSON.mockResolvedValue({
      usedFallback: false,
      data: {
        answer: "Arrays in JavaScript are zero-indexed, so the first element is at index 0.",
        groundedInSources: true,
        citations: ["MDN Array", "Nonexistent book"],
        sourceNote: "Grounded in retrieved MDN Web Docs.",
      },
    });

    const res = await chatPost(
      new Request("http://localhost/api/teach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: "JavaScript arrays",
          subject: "Web Development",
          question: "Why does indexing start at zero?",
          sources: [
            {
              title: "Unverified supplied source",
              url: "https://example.com",
              excerpt: "Unverified student input.",
            },
          ],
        }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.groundedInSources).toBe(true);
    expect(json.data.citations).toEqual(["MDN Array"]);
    expect(mocks.retrieveLearningSources).toHaveBeenCalledWith("JavaScript arrays", "javascript", { allowReferenceSearch: true });
    expect(mocks.generateJSON.mock.calls[0][0].prompt).not.toContain("Unverified student input");
  });

  it("generates deterministic binary search and bubble sort visualization frames", () => {
    const bs = buildBinarySearchFrames([2, 5, 8, 12, 16], 12);
    expect(bs.type).toBe("searching");
    expect(bs.frames.length).toBeGreaterThan(0);
    expect(bs.frames.at(-1).output).toContain("Found at index 3");

    const sort = buildBubbleSortFrames([5, 1, 4]);
    expect(sort.type).toBe("sorting");
    expect(sort.frames.at(-1).items).toEqual([1, 4, 5]);
  });
});
