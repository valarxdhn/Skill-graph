import { FRESH_TTL_MS, STALE_TTL_MS } from "./sourceScoring.js";

const CACHE_LIMIT = 100;
const sourceCache = new Map();
const lastRequestAt = new Map();
const hostQueues = new Map();

export function canonicalizeTopic(topic) {
  return String(topic || "").toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

export function buildCacheKey(topic, language = "javascript", adapters = []) {
  const adapterPart = Array.isArray(adapters) && adapters.length ? adapters.join(",") : "default";
  return `${String(language).toLocaleLowerCase()}:${adapterPart}:${canonicalizeTopic(topic)}`;
}

export function getCachedSources(key, { allowStale = false, forceRefresh = false } = {}) {
  if (forceRefresh) return null;
  const entry = sourceCache.get(key);
  if (!entry) return null;
  const age = Date.now() - entry.cachedAt;
  if (age < FRESH_TTL_MS) {
    return {
      sources: entry.sources.map((source) => ({ ...source, freshness: "fresh" })),
      cache: "hit",
    };
  }
  if (allowStale && age < STALE_TTL_MS) {
    return {
      sources: entry.sources.map((source) => ({ ...source, freshness: "stale" })),
      cache: "stale",
    };
  }
  if (age >= STALE_TTL_MS) {
    sourceCache.delete(key);
  }
  return null;
}

export function setCachedSources(key, sources) {
  sourceCache.delete(key);
  sourceCache.set(key, { sources, cachedAt: Date.now() });
  while (sourceCache.size > CACHE_LIMIT) {
    sourceCache.delete(sourceCache.keys().next().value);
  }
}

export function clearKnowledgeCache() {
  sourceCache.clear();
  lastRequestAt.clear();
  hostQueues.clear();
}

export async function waitForHostSlot(host, intervalMs = 1000) {
  const previous = hostQueues.get(host) || Promise.resolve();
  const next = previous
    .catch(() => {})
    .then(async () => {
      const now = Date.now();
      const last = lastRequestAt.get(host) || 0;
      const wait = Math.max(0, last + intervalMs - now);
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      lastRequestAt.set(host, Date.now());
    });
  hostQueues.set(host, next);
  await next;
}
