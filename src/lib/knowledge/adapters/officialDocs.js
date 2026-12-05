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
      arrays: "Arrays.html",
      list: "List.html",
      hashmap: "HashMap.html",
      collections: "Collections.html",
    },
  },
};

function resolveTarget(topic, language) {
  const config = LANGUAGE_DOC_TARGETS[String(language || "").toLocaleLowerCase()];
  if (!config) return null;
  const lower = String(topic || "").toLocaleLowerCase();
  for (const [keyword, slug] of Object.entries(config.slugs)) {
    if (lower.includes(keyword)) {
      return {
        ...config,
        url: `${config.origin}${config.basePath}${slug}`,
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
  languages: ["python", "nodejs", "java"],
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
