import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearKnowledgeCache,
  discoverResources,
  listAdapters,
  retrieveLearningSources,
} from "../src/lib/knowledge/index.js";

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  clearKnowledgeCache();
  vi.unstubAllGlobals();
});

describe("external knowledge intelligence engine", () => {
  it.each([
    ["python", "Python", "https://docs.python.org/3/tutorial/introduction.html"],
    ["python", "Python data structures", "https://docs.python.org/3/tutorial/datastructures.html"],
    ["java", "Java", "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/index.html"],
    ["java", "Generics", "https://docs.oracle.com/javase/tutorial/java/generics/why.html"],
    ["java", "Classes and objects", "https://docs.oracle.com/javase/tutorial/java/javaOO/classes.html"],
    ["sql", "SQL joins", "https://www.postgresql.org/docs/current/tutorial-join.html"],
  ])("uses the approved %s documentation for teaching retrieval", async (language, topic, url) => {
    const fetchSource = vi.fn(async () => new Response(
      `<main><h1>${topic}</h1><p>This official documentation introduces ${topic} and includes examples that explain the related programming concepts and terminology.</p></main>`
    ));
    vi.stubGlobal("fetch", fetchSource);
    const result = await retrieveLearningSources(topic, language);
    expect(fetchSource).toHaveBeenCalledWith(url, expect.objectContaining({ redirect: "error" }));
    expect(result.sources[0]).toMatchObject({ url, reliability: "official", freshness: "fresh" });
  });

  it("retrieves both project references for the combined NumPy and pandas skill", async () => {
    vi.stubGlobal("fetch", vi.fn(async url => new Response(
      "<main>Getting started with the data structures and numerical operations documented by the project at " + url + "</main>"
    )));
    const result = await retrieveLearningSources("NumPy & Pandas", "python");
    expect(result.sources.map(source => new URL(source.url).host).sort()).toEqual(["numpy.org", "pandas.pydata.org"]);
  });

  it("searches attributed references when a specialized connector has no topic match", async () => {
    const fetchSource = vi.fn(async () => jsonResponse({ query: { pages: [{
      title: "Python decorator", extract: "A Python decorator wraps a function to add behavior. Decorators can transform how the wrapped function is called.",
    }] } }));
    vi.stubGlobal("fetch", fetchSource);
    const result = await retrieveLearningSources("decorators", "python", { allowReferenceSearch: true });
    expect(new URL(fetchSource.mock.calls[0][0]).searchParams.get("gsrsearch")).toBe("decorators python");
    expect(result.sources[0]).toMatchObject({ title: "Python decorator", reliability: "reference" });
  });

  it("registers multiple source adapters across categories", () => {
    const adapters = listAdapters();
    const ids = adapters.map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(["mdn", "official-docs", "github", "educational-resources"]));
  });

  it("discovers and deduplicates resources across adapters", async () => {
    const duplicateHtml =
      "<main><h1>Python Arrays</h1><p>Python array module defines an object type which can compactly represent an array of basic values.</p></main>";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        const target = String(url);
        if (target.includes("docs.python.org")) {
          return new Response(duplicateHtml, { headers: { "Content-Type": "text/html" } });
        }
        if (target.includes("api.github.com/search")) {
          return jsonResponse({
            items: [
              {
                full_name: "org/python-arrays",
                html_url: "https://github.com/org/python-arrays",
                description: "Python arrays examples and exercises for beginners learning data structures.",
                stargazers_count: 150,
                owner: { login: "org" },
                license: { spdx_id: "MIT" },
              },
            ],
          });
        }
        if (target.includes("api.github.com/repos")) {
          return new Response(
            "Python arrays tutorial with clear examples of indexing, slicing, and iteration for students.",
            { headers: { "Content-Type": "text/plain" } }
          );
        }
        if (target.includes("wikipedia.org")) {
          return jsonResponse({
            title: "Array (data structure)",
            extract:
              "In computer science, an array is a data structure consisting of a collection of elements, each identified by an array index.",
            content_urls: { desktop: { page: "https://en.wikipedia.org/wiki/Array_(data_structure)" } },
          });
        }
        return new Response("", { status: 404 });
      })
    );

    const result = await discoverResources({ topic: "arrays", language: "python" });
    expect(result.cache).toBe("miss");
    expect(result.sources.length).toBeGreaterThanOrEqual(2);
    const urls = result.sources.map((s) => s.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("supports forced cache refresh", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        "<main><h1>Python Functions</h1><p>The Python interpreter has a number of functions and types built into it that are always available.</p></main>",
        { headers: { "Content-Type": "text/html" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    await discoverResources({ topic: "functions", language: "python", adapters: ["official-docs"] });
    const cached = await discoverResources({ topic: "functions", language: "python", adapters: ["official-docs"] });
    expect(cached.cache).toBe("hit");

    const refreshed = await discoverResources({
      topic: "functions",
      language: "python",
      adapters: ["official-docs"],
      refresh: true,
    });
    expect(refreshed.cache).toBe("miss");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
