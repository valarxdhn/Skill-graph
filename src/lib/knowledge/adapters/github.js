import { extractPlainText, hashContent } from "../contentExtractor.js";
import { fetchAllowlisted } from "../httpClient.js";
import { buildAttributedSource } from "../sourceAttribution.js";
import { evaluateSourceRelevance } from "../sourceScoring.js";

const GITHUB_API_ORIGIN = "https://api.github.com";

export const githubAdapter = {
  id: "github",
  name: "Public GitHub Educational Repositories",
  category: "public-repo",
  languages: ["*"],
  reliability: "community",
  reliabilityScore: 0.72,

  async retrieve(topic, { language = "javascript", maxResults = 1 } = {}) {
    const query = encodeURIComponent(`${topic} ${language} tutorial OR examples in:name,description`);
    const searchBody = await fetchAllowlisted(
      `${GITHUB_API_ORIGIN}/search/repositories?q=${query}&sort=stars&order=desc&per_page=3`,
      { headers: { Accept: "application/vnd.github+json" } }
    );

    let payload;
    try {
      payload = JSON.parse(searchBody);
    } catch {
      return [];
    }

    const items = Array.isArray(payload?.items) ? payload.items : [];
    const sources = [];
    for (const repo of items.slice(0, maxResults)) {
      const fullName = String(repo?.full_name || "").trim();
      const htmlUrl = String(repo?.html_url || "").trim();
      const description = String(repo?.description || "").trim();
      if (!fullName || !htmlUrl.startsWith("https://github.com/")) continue;

      let readmeText = description;
      try {
        const readmeBody = await fetchAllowlisted(`${GITHUB_API_ORIGIN}/repos/${fullName}/readme`, {
          headers: { Accept: "application/vnd.github.raw+json" },
        });
        readmeText = extractPlainText(readmeBody);
      } catch {
        readmeText = extractPlainText(description);
      }

      if (readmeText.length < 80) continue;
      const relevanceScore = evaluateSourceRelevance(
        topic,
        fullName,
        `${description} ${readmeText.slice(0, 300)}`,
        Math.min(10, Math.log10((repo?.stargazers_count || 1) + 1) * 2)
      );
      if (relevanceScore <= 0) continue;

      sources.push(
        buildAttributedSource({
          sourceName: "GitHub Public Repository",
          sourceCategory: "public-repo",
          title: fullName,
          url: htmlUrl,
          excerpt: readmeText,
          retrievedAt: new Date().toISOString(),
          contentHash: hashContent(readmeText),
          relevanceScore: Number(relevanceScore.toFixed(3)),
          reliability: "community",
          reliabilityScore: 0.72,
          freshness: "fresh",
          attribution: `${repo?.owner?.login || "GitHub"} (${fullName})`,
          license: repo?.license?.spdx_id || "See repository license",
        })
      );
    }
    return sources;
  },
};
