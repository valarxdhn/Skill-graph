import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearKnowledgeSourceCache,
  evaluateSourceRelevance,
  extractDocumentationText,
  KnowledgeSourceError,
  retrieveLearningSources,
} from "../src/lib/knowledgeSources.js";

function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

afterEach(() => {
  clearKnowledgeSourceCache();
  vi.unstubAllGlobals();
});

describe("external knowledge retrieval", () => {
  it("extracts bounded readable text and ignores non-content HTML", () => {
    expect(
      extractDocumentationText(
        "<nav>menu</nav><main><h1>Array</h1><p>Items &amp; values</p><script>hidden</script></main>"
      )
    ).toContain("Array Items & values");
    expect(extractDocumentationText("<main>&#99999999999;</main>")).toContain("&#99999999999;");
  });

  it("ranks relevant results and retrieves attributed official documentation once", async () => {
    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/api/v1/search")) {
        return jsonResponse({
          documents: [
            {
              title: "Array",
              mdn_url: "/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array",
              summary: "JavaScript arrays store collections of values.",
              score: 40,
            },
            {
              title: "Not allowlisted",
              mdn_url: "https://example.invalid/en-US/docs/array",
              summary: "JavaScript array information.",
              score: 30,
            },
          ],
        });
      }
      return new Response(
        "<main><h1>Array</h1><p>JavaScript arrays store collections of values and provide methods to work with those items.</p></main>",
        { headers: { "Content-Type": "text/html" } }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = await retrieveLearningSources("JavaScript arrays");
    const second = await retrieveLearningSources(" javascript   arrays ");

    expect(first.cache).toBe("miss");
    expect(first.sources).toHaveLength(1);
    expect(first.sources[0]).toMatchObject({
      reliability: "official",
      freshness: "fresh",
      attribution: "MDN contributors, MDN Web Docs",
      license: "CC BY-SA 2.5",
    });
    expect(first.sources[0].contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get("q")).toBe("arrays");
    expect(second.cache).toBe("hit");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects unsupported language and exposes upstream rate limits", async () => {
    await expect(retrieveLearningSources("arrays", "python")).rejects.toMatchObject({
      code: "LANGUAGE_NOT_SUPPORTED",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 429, headers: { "Retry-After": "15" } }))
    );
    await expect(retrieveLearningSources("JavaScript arrays")).rejects.toMatchObject({
      code: "SOURCE_RATE_LIMITED",
      retryAfterSeconds: 15,
    });
  });

  it("rejects a search result that does not point to allowlisted documentation", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          documents: [
            {
              title: "JavaScript array",
              mdn_url: "https://example.invalid/en-US/docs/Array",
              summary: "JavaScript array documentation.",
              score: 50,
            },
          ],
        })
      )
    );
    await expect(retrieveLearningSources("JavaScript array")).rejects.toMatchObject({
      code: "NO_RELEVANT_SOURCES",
    });
  });

  it("requires a topic-specific match so provider ranking cannot promote generic pages", () => {
    expect(evaluateSourceRelevance("JavaScript array", "Array", "JavaScript values", 20))
      .toBeGreaterThan(evaluateSourceRelevance("JavaScript array", "CSS selectors", "", 0));
    expect(evaluateSourceRelevance("JavaScript array", "JavaScript", "A programming language", 100))
      .toBe(0);
    expect(evaluateSourceRelevance("JavaScript", "JavaScript", "A programming language", 100))
      .toBeGreaterThan(0);
  });
});
