import { extractPlainText, hashContent } from "../contentExtractor.js";
import { fetchAllowlisted } from "../httpClient.js";
import { buildAttributedSource } from "../sourceAttribution.js";
import { evaluateSourceRelevance } from "../sourceScoring.js";

const WIKIPEDIA_API_ORIGIN = "https://en.wikipedia.org";

export const educationalResourcesAdapter = {
  id: "educational-resources",
  name: "Open Educational Reference (Wikipedia CS)",
  category: "open-educational-resource",
  languages: ["*"],
  reliability: "reference",
  reliabilityScore: 0.8,

  async retrieve(topic) {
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
