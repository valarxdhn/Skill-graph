import { catalogueReferences } from "../catalogueReferences.js";
import { extractDocumentationText, extractPlainText, hashContent } from "../contentExtractor.js";
import { fetchAllowlisted, KnowledgeSourceError } from "../httpClient.js";
import { buildAttributedSource } from "../sourceAttribution.js";
import { evaluateSourceRelevance } from "../sourceScoring.js";

const WIKIPEDIA_API_ORIGIN = "https://en.wikipedia.org";

export const educationalResourcesAdapter = {
  id: "educational-resources",
  name: "Educational references",
  category: "open-educational-resource",
  languages: ["*"],
  reliability: "reference",
  reliabilityScore: 0.8,

  async retrieve(topic, { language } = {}) {
    if (language === "general") {
      const pages = catalogueReferences(topic);
      if (!pages.length) return searchReferences(topic);
      const sources = [];
      let failure;
      for (const [, publisher, title, url] of pages) {
        try {
          const excerpt = extractDocumentationText(await fetchAllowlisted(url));
          if (excerpt.length < 80) continue;
          sources.push(buildAttributedSource({
            sourceName: publisher, sourceCategory: "open-educational-resource", title, url, excerpt,
            retrievedAt: new Date().toISOString(), contentHash: hashContent(excerpt), relevanceScore: 1,
            reliability: "reference", reliabilityScore: 0.9, attribution: publisher, license: "See source terms",
          }));
        } catch (error) { failure = error; }
      }
      if (sources.length) return sources;
      if (failure) throw failure;
      return [];
    }
    const slug = encodeURIComponent(String(topic || "").trim().replace(/\s+/g, "_"));
    if (!slug) return [];

    const summaryBody = await fetchAllowlisted(
      `${WIKIPEDIA_API_ORIGIN}/api/rest_v1/page/summary/${slug}`,
      { headers: { Accept: "application/json" } }
    );

    let payload;
    try {
      payload = JSON.parse(summaryBody);
    } catch {
      return [];
    }

    const extract = extractPlainText(payload?.extract || "");
    const pageUrl = payload?.content_urls?.desktop?.page;
    const title = String(payload?.title || "").trim();
    if (!title || !pageUrl || extract.length < 80) return [];

    const relevanceScore = evaluateSourceRelevance(topic, title, extract.slice(0, 400), 6);
    if (relevanceScore <= 0) return [];

    return [
      buildAttributedSource({
        sourceName: "Wikipedia Open Reference",
        sourceCategory: "open-educational-resource",
        title,
        url: pageUrl,
        excerpt: extract,
        retrievedAt: new Date().toISOString(),
        contentHash: hashContent(extract),
        relevanceScore: Number(relevanceScore.toFixed(3)),
        reliability: "reference",
        reliabilityScore: 0.8,
        freshness: "fresh",
        attribution: "Wikipedia contributors",
        license: "CC BY-SA 4.0",
      }),
    ];
  },
};

async function searchReferences(topic) {
  const url = new URL("/w/api.php", WIKIPEDIA_API_ORIGIN);
  url.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2",
    generator: "search", gsrsearch: topic, gsrnamespace: "0", gsrlimit: "3",
    prop: "extracts", exlimit: "3",
    exintro: "1", explaintext: "1", exsentences: "8",
  });
  const payload = JSON.parse(await fetchAllowlisted(url, { headers: { Accept: "application/json" } }));
  if (payload.error) throw new KnowledgeSourceError("SOURCE_UNAVAILABLE", "The educational reference search is temporarily unavailable.");
  const results = [];
  for (const page of payload.query?.pages || []) {
    const excerpt = extractPlainText(page.extract);
    const title = String(page.title || "").trim();
    const score = evaluateSourceRelevance(topic, title, excerpt, 6);
    if (!title || excerpt.length < 80 || score < 0.28 || /may refer to:/i.test(excerpt)) continue;
    results.push(buildAttributedSource({
      sourceName: "Wikipedia", sourceCategory: "open-educational-resource", title,
      url: WIKIPEDIA_API_ORIGIN + "/wiki/" + encodeURIComponent(title.replaceAll(" ", "_")),
      excerpt, retrievedAt: new Date().toISOString(), contentHash: hashContent(excerpt),
      relevanceScore: score, reliability: "reference", reliabilityScore: 0.8,
      attribution: "Wikipedia contributors", license: "CC BY-SA 4.0",
    }));
  }
  return results;
}
