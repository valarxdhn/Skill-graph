import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  checkProviderAvailability: vi.fn(),
  generateJSON: vi.fn(),
  retrieveLearningSources: vi.fn(),
}));

vi.mock("../src/lib/aiClient.js", () => ({
  checkProviderAvailability: mocks.checkProviderAvailability,
  generateJSON: mocks.generateJSON,
}));

vi.mock("../src/lib/knowledgeSources.js", () => ({
  retrieveLearningSources: mocks.retrieveLearningSources,
  KnowledgeSourceError: class KnowledgeSourceError extends Error {},
}));

import { GET as getKnowledge } from "../src/app/api/knowledge/route.js";
import { POST as postTeachingFeedback } from "../src/app/api/teach/feedback/route.js";
import { POST as postTeach } from "../src/app/api/teach/route.js";

const lesson = {
  title: "Array indexes",
  objectives: ["Describe zero-based indexing", "Trace a lookup"],
  prerequisites: ["Values"],
  explanation: "A JavaScript array stores an ordered collection. Each position has an index, and this index starts at zero. The index lets you access the value at that position.",
  analogy: "Think of the index as a seat number in a row where numbering starts at zero.",
  examples: [{ scenario: "A class roster has several names.", walkthrough: "Use a position number to refer to one name. The first position is zero." }],
  demonstration: [
    { step: "Start with values", observation: "Positions begin at zero." },
    { step: "Choose an index", observation: "The matching value is selected." },
    { step: "Check the boundary", observation: "An index must be within the collection." },
  ],
  commonMistakes: [
    { misconception: "The first index is one.", correction: "JavaScript arrays begin at index zero." },
    { misconception: "Length is the final index.", correction: "Length counts values; the final index is one less." },
  ],
  checkQuestion: "Why is the last index one less than the array length?",
  exercises: [{ prompt: "Explain the valid indexes for four elements.", hint: "Start counting from zero." }],
  assessmentPrompt: "Explain how you would safely access the final array item.",
  visualization: {
    type: "array",
    frames: [{ label: "Three values", items: ["A", "B", "C"], activeIndexes: [1], variables: { length: 3 }, output: "" }],
  },
};

const source = {
  title: "Array",
  url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array",
  excerpt: "JavaScript arrays store ordered collections of values and provide methods to retrieve and update their elements.",
  retrievedAt: "2026-01-02T00:00:00.000Z",
  contentHash: "a".repeat(64),
  relevanceScore: 0.9,
  reliability: "official",
  reliabilityScore: 0.98,
  freshness: "fresh",
  attribution: "MDN contributors, MDN Web Docs",
  license: "CC BY-SA 2.5",
};

function request(url, body, method = "POST") {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function bodyOf(response) {
  return response.json();
}

beforeEach(() => {
  mocks.checkProviderAvailability.mockReset().mockReturnValue({ configured: true });
  mocks.generateJSON.mockReset();
  mocks.retrieveLearningSources.mockReset();
  mocks.retrieveLearningSources.mockResolvedValue({ sources: [source], cache: "miss" });
});

describe("dynamic teaching routes", () => {
  it("retrieves official sources independently of AI credentials", async () => {
    const response = await getKnowledge(
      new Request("http://localhost/api/knowledge?topic=JavaScript%20arrays")
    );
    const body = await bodyOf(response);

    expect(response.status).toBe(200);
    expect(body.data.sources[0]).toMatchObject({
      url: source.url,
      attribution: source.attribution,
      contentHash: source.contentHash,
    });
    expect(mocks.generateJSON).not.toHaveBeenCalled();
  });

  it("generates a source-grounded lesson at a deterministic adaptive depth", async () => {
    mocks.generateJSON.mockResolvedValue({
      data: lesson,
      usedFallback: false,
      cached: false,
    });
    const response = await postTeach(
      request("http://localhost/api/teach", {
        topic: "JavaScript arrays",
        language: "javascript",
        learnerLevel: "advanced",
        knownConcepts: ["Variables"],
        history: [
          {
            topic: "JavaScript arrays",
            language: "javascript",
            level: "advanced",
            masteryScore: 45,
            misconceptions: ["Index starts at one"],
            at: "2026-01-01T00:00:00.000Z",
          },
        ],
      })
    );
    const body = await bodyOf(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      lesson,
      sources: [source],
      teachingLevel: "intermediate",
      adaptation: "reteach-with-simpler-depth",
      traceKind: "illustrative-not-executed",
      contentOrigin: "ai-generated-from-retrieved-sources",
    });
    const contract = mocks.generateJSON.mock.calls[0][0].schema;
    const section = { title: "Lookup", explanation: lesson.explanation, sourceIndex: 0 };
    expect(contract.safeParse({ ...lesson, sections: [section, { ...section, title: "Boundaries" }] }).success).toBe(true);
    expect(contract.safeParse({ ...lesson, sections: [section, { ...section, sourceIndex: 1 }] }).success).toBe(false);
    expect(contract.safeParse(lesson).success).toBe(false);
    expect(mocks.generateJSON.mock.calls[0][0].prompt).toContain(source.url);
    expect(mocks.generateJSON.mock.calls[0][0].cacheResponse).toBe(false);
  });

  it("streams real retrieval and lesson stages before the terminal result", async () => {
    mocks.retrieveLearningSources.mockImplementation(async (_topic, _language, options) => {
      options.onRank();
      return { sources: [source], cache: "miss" };
    });
    mocks.generateJSON.mockResolvedValue({ data: lesson, usedFallback: false, cached: false });
    const req = request("http://localhost/api/teach", {
      topic: "virtual memory", language: "general", learnerLevel: "beginner", knownConcepts: [], history: [],
    });
    req.headers.set("Accept", "application/x-ndjson");
    const response = await postTeach(req);
    const events = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
    expect(events.slice(0, -1).map(event => event.stage)).toEqual(["context", "resources", "relevance", "lesson"]);
    expect(events.at(-1)).toMatchObject({ status: 200, result: { data: { lesson } } });
  });

  it("reports missing provider configuration before requesting sources", async () => {
    mocks.checkProviderAvailability.mockReturnValue({ configured: false, reason: "no-key" });
    const response = await postTeach(
      request("http://localhost/api/teach", {
        topic: "JavaScript arrays",
        language: "javascript",
        learnerLevel: "beginner",
        knownConcepts: [],
        history: [],
      })
    );
    expect(response.status).toBe(503);
    expect(await bodyOf(response)).toMatchObject({ error: { code: "AI_NOT_CONFIGURED" }, data: null });
    expect(mocks.retrieveLearningSources).not.toHaveBeenCalled();
    expect(mocks.generateJSON).not.toHaveBeenCalled();
  });

  it("does not substitute a predefined lesson when the provider is unavailable", async () => {
    mocks.generateJSON.mockResolvedValue({
      data: null,
      usedFallback: true,
      reason: "AI_PROVIDER_UNAVAILABLE",
    });
    const response = await postTeach(
      request("http://localhost/api/teach", {
        topic: "JavaScript arrays",
        language: "javascript",
        learnerLevel: "beginner",
        knownConcepts: [],
        history: [],
      })
    );
    const body = await bodyOf(response);

    expect(response.status).toBe(503);
    expect(body).toMatchObject({
      success: false,
      error: { code: "AI_PROVIDER_UNAVAILABLE" },
    });
    expect(body.data).toBeNull();
  });

  it("uses a deterministic mastery gate and returns source-attributed feedback", async () => {
    mocks.generateJSON.mockResolvedValue({
      data: {
        feedback: "You explained the zero-based boundary correctly.",
        misconceptions: [],
        alternativeExplanation: "Think of indexes as positions counted from zero.",
        masteryScore: 80,
      },
      usedFallback: false,
      cached: false,
    });
    const response = await postTeachingFeedback(
      request("http://localhost/api/teach/feedback", {
        topic: "JavaScript arrays",
        language: "javascript",
        learnerLevel: "beginner",
        answer: "The last index is length minus one because positions start at zero.",
        question: lesson.checkQuestion,
        lesson,
        history: [],
      })
    );
    const body = await bodyOf(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      masteryStatus: "demonstrated",
      nextAction: "advance",
      masteryThreshold: 80,
      nextLevel: "intermediate",
      sources: [source],
    });
  });

  it("rejects malformed or unsupported teaching requests", async () => {
    const response = await postTeach(
      request("http://localhost/api/teach", {
        topic: "arrays",
        language: "python",
        learnerLevel: "expert",
        knownConcepts: [],
        history: [],
      })
    );
    expect(response.status).toBe(400);
    expect(mocks.retrieveLearningSources).not.toHaveBeenCalled();
    expect(mocks.generateJSON).not.toHaveBeenCalled();
  });
});
