import { extractDocumentationText, hashContent } from "../contentExtractor.js";
import { fetchAllowlisted } from "../httpClient.js";
import { buildAttributedSource } from "../sourceAttribution.js";
import { evaluateSourceRelevance } from "../sourceScoring.js";

const MDN_ORIGIN = "https://developer.mozilla.org";

function getSearchTopic(topic) {
  const specific = String(topic || "")
    .replace(/\b(?:js|javascript|programming)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return specific || topic;
}

function validateMdnUrl(path) {
  let url;
  try {
    url = new URL(path, MDN_ORIGIN);
  } catch {
    return null;
  }
  if (
    url.origin !== MDN_ORIGIN ||
    !url.pathname.startsWith("/en-US/docs/") ||
    url.username ||
    url.password
  ) {
    return null;
  }
  url.search = "";
  url.hash = "";
  return url;
}

export const mdnAdapter = {
  id: "mdn",
  name: "MDN Web Docs",
  category: "official-docs",
  languages: ["javascript", "web", "html", "css"],
  reliability: "official",
  reliabilityScore: 0.95,

  async retrieve(topic, { maxResults = 2 } = {}) {
    const query = encodeURIComponent(getSearchTopic(topic));
    const searchBody = await fetchAllowlisted(`${MDN_ORIGIN}/api/v1/search?q=${query}&locale=en-US`, {
      headers: { Accept: "application/json" },
    });

    let searchPayload;
    try {
      searchPayload = JSON.parse(searchBody);
    } catch {
      return [];
    }

    const candidates = (Array.isArray(searchPayload?.documents) ? searchPayload.documents : [])
      .map((doc) => {
        const url = validateMdnUrl(doc?.mdn_url || "");
        const title = String(doc?.title || "").trim();
        const summary = String(doc?.summary || "").trim();
        if (!url || !title) return null;
        return {
          url: url.toString(),
          title,
          relevanceScore: evaluateSourceRelevance(topic, title, summary, doc?.score),
        };
      })
      .filter((doc) => doc && doc.relevanceScore > 0)
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, maxResults);

    const sources = [];
    for (const candidate of candidates) {
      const html = await fetchAllowlisted(candidate.url, { headers: { Accept: "text/html" } });
      const excerpt = extractDocumentationText(html);
      if (excerpt.length < 80) continue;
      sources.push(
        buildAttributedSource({
          sourceName: "MDN Web Docs",
          sourceCategory: "official-docs",
          title: candidate.title,
          url: candidate.url,
          excerpt,
          retrievedAt: new Date().toISOString(),
          contentHash: hashContent(excerpt),
          relevanceScore: Number(candidate.relevanceScore.toFixed(3)),
          reliability: "official",
          reliabilityScore: 0.95,
          freshness: "fresh",
          attribution: "MDN contributors, MDN Web Docs",
          license: "CC BY-SA 2.5",
        })
      );
    }
    return sources;
  },
};
