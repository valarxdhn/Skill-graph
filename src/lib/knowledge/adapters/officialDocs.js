import { extractDocumentationText, hashContent } from "../contentExtractor.js";
import { fetchAllowlisted } from "../httpClient.js";
import { buildAttributedSource } from "../sourceAttribution.js";
import { evaluateSourceRelevance } from "../sourceScoring.js";

const LANGUAGE_DOC_TARGETS = {
  python: {
    name: "Python Official Documentation",
    origin: "https://docs.python.org",
    basePath: "/3/library/",
    attribution: "Python Software Foundation",
    license: "PSF License / CC0",
    slugs: {
      arrays: "array.html",
      lists: "stdtypes.html",
      dictionaries: "stdtypes.html",
      functions: "functions.html",
      recursion: "functions.html",
      sorting: "functions.html",
      "binary search": "bisect.html",
      collections: "collections.html",
      "control flow": "../tutorial/controlflow.html",
      "data structures": "../tutorial/datastructures.html",
    },
  },
  nodejs: {
    name: "Node.js Official Documentation",
    origin: "https://nodejs.org",
    basePath: "/api/",
    attribution: "OpenJS Foundation / Node.js Contributors",
    license: "MIT License",
    slugs: {
      fs: "fs.html",
      http: "http.html",
      events: "events.html",
      streams: "stream.html",
      buffer: "buffer.html",
    },
  },
  java: {
    name: "Oracle Java Documentation",
    origin: "https://docs.oracle.com",
    basePath: "/en/java/javase/21/docs/api/java.base/java/util/",
    attribution: "Oracle and/or its affiliates",
    license: "Oracle Documentation License",
    slugs: {
      "primitive types": "/javase/tutorial/java/nutsandbolts/datatypes.html",
      "control flow": "/javase/tutorial/java/nutsandbolts/flow.html",
      "java fundamentals": "/javase/tutorial/java/nutsandbolts/index.html",
      "classes and objects": "/javase/tutorial/java/javaOO/classes.html",
      "object-oriented": "/javase/tutorial/java/javaOO/classes.html",
      constructors: "/javase/tutorial/java/javaOO/constructors.html",
      constructor: "/javase/tutorial/java/javaOO/constructors.html",
      overloading: "/javase/tutorial/java/javaOO/methods.html",
      interfaces: "/javase/tutorial/java/IandI/createinterface.html",
      packages: "/javase/tutorial/java/package/packages.html",
      exceptions: "/javase/tutorial/essential/exceptions/index.html",
      threads: "/javase/tutorial/essential/concurrency/threads.html",
      enumerations: "/javase/tutorial/java/javaOO/enum.html",
      generics: "/javase/tutorial/java/generics/why.html",
      autoboxing: "/javase/tutorial/java/data/autoboxing.html",
      inheritance: "/javase/tutorial/java/IandI/subclasses.html",
      arrays: "/javase/tutorial/java/nutsandbolts/arrays.html",
      list: "List.html",
      hashmap: "HashMap.html",
      collections: "Collections.html",
    },
  },
  sql: {
    name: "PostgreSQL Documentation",
    origin: "https://www.postgresql.org",
    basePath: "/docs/current/",
    attribution: "PostgreSQL Global Development Group",
    license: "PostgreSQL License",
    slugs: {
      join: "tutorial-join.html",
      transaction: "tutorial-transactions.html",
      select: "tutorial-select.html",
      sql: "tutorial-sql.html",
    },
  },
};

function resolveTarget(topic, language) {
  const config = LANGUAGE_DOC_TARGETS[String(language || "").toLocaleLowerCase()];
  if (!config) return null;
  const lower = String(topic || "").trim().toLocaleLowerCase();
  if (config === LANGUAGE_DOC_TARGETS.python && ["python", "python basics", "introduction to python", "python programming"].includes(lower)) {
    return { ...config, url: new URL("/3/tutorial/introduction.html", config.origin).href, matchedKeyword: "Python" };
  }
  if (config === LANGUAGE_DOC_TARGETS.java && ["java", "java programming", "java basics"].includes(lower)) {
    return { ...config, url: new URL("/javase/tutorial/java/nutsandbolts/index.html", config.origin).href, matchedKeyword: "Java" };
  }
  for (const [keyword, slug] of Object.entries(config.slugs)) {
    if (lower.includes(keyword)) {
      return {
        ...config,
        url: new URL(slug, `${config.origin}${config.basePath}`).href,
        matchedKeyword: keyword,
      };
    }
  }
  return null;
}

export const officialDocsAdapter = {
  id: "official-docs",
  name: "Official Language Documentation",
  category: "official-docs",
  languages: ["python", "nodejs", "java", "sql"],
  reliability: "official",
  reliabilityScore: 0.94,

  async retrieve(topic, { language = "python" } = {}) {
    const target = resolveTarget(topic, language);
    if (!target) return [];

    const html = await fetchAllowlisted(target.url, { headers: { Accept: "text/html" } });
    const excerpt = extractDocumentationText(html);
    if (excerpt.length < 80) return [];

    const relevanceScore = evaluateSourceRelevance(topic, target.matchedKeyword, excerpt.slice(0, 400), 5);
    if (relevanceScore <= 0) return [];

    return [
      buildAttributedSource({
        sourceName: target.name,
        sourceCategory: "official-docs",
        title: `${target.name}: ${target.matchedKeyword}`,
        url: target.url,
        excerpt,
        retrievedAt: new Date().toISOString(),
        contentHash: hashContent(excerpt),
        relevanceScore: Number(relevanceScore.toFixed(3)),
        reliability: "official",
        reliabilityScore: 0.94,
        freshness: "fresh",
        attribution: target.attribution,
        license: target.license,
      }),
    ];
  },
};
