export const FRESH_TTL_MS = 60 * 60 * 1000;
export const STALE_TTL_MS = 24 * 60 * 60 * 1000;
export const OUTDATED_AGE_MS = 180 * 24 * 60 * 60 * 1000;

function getTopicTokens(text) {
  return new Set(
    String(text || "")
      .toLocaleLowerCase()
      .split(/[^a-z0-9+#]+/)
      .filter((token) => token.length > 1)
  );
}

export function evaluateSourceRelevance(topic, title, summary, score = 0) {
  const topicTokens = getTopicTokens(topic);
  const specificTokens = [...topicTokens].filter(
    (token) => !["js", "javascript", "python", "java", "cpp", "c++", "programming"].includes(token)
  );
  const requested = new Set(specificTokens.length ? specificTokens : topicTokens);
  const candidate = getTopicTokens(`${title} ${summary}`);
  const overlap = [...requested].filter((token) => candidate.has(token)).length;
  const tokenScore = requested.size ? overlap / requested.size : 0;
  if (overlap === 0) return 0;
  const providerScore = Number.isFinite(score) ? score / (score + 10) : 0;
  return Math.min(1, tokenScore * 0.8 + providerScore * 0.2);
}

export function computeFreshnessStatus(retrievedAt, now = Date.now(), publishedOrModifiedAt = null) {
  const retrievedMs = Date.parse(retrievedAt);
  if (Number.isFinite(publishedOrModifiedAt ? Date.parse(publishedOrModifiedAt) : NaN)) {
    const modifiedMs = Date.parse(publishedOrModifiedAt);
    if (now - modifiedMs > OUTDATED_AGE_MS) {
      return "stale";
    }
  }
  if (!Number.isFinite(retrievedMs)) return "stale";
  return now - retrievedMs <= FRESH_TTL_MS ? "fresh" : "stale";
}

export function rankAndDeduplicateSources(sources, maxSources = 3) {
  const seenUrls = new Set();
  const seenHashes = new Set();
  const ranked = [...sources].sort((a, b) => {
    const scoreA = (a.relevanceScore || 0) * 0.65 + (a.reliabilityScore || 0) * 0.35;
    const scoreB = (b.relevanceScore || 0) * 0.65 + (b.reliabilityScore || 0) * 0.35;
    return scoreB - scoreA;
  });

  const unique = [];
  for (const source of ranked) {
    if (!source?.url || !source?.contentHash) continue;
    if (seenUrls.has(source.url) || seenHashes.has(source.contentHash)) continue;
    seenUrls.add(source.url);
    seenHashes.add(source.contentHash);
    unique.push(source);
    if (unique.length >= maxSources) break;
  }
  return unique;
}
