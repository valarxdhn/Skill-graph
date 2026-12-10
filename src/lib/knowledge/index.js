import { mdnAdapter } from "./adapters/mdn.js";
import { officialDocsAdapter } from "./adapters/officialDocs.js";
import { githubAdapter } from "./adapters/github.js";
import { educationalResourcesAdapter } from "./adapters/educationalResources.js";
import { extractDocumentationText } from "./contentExtractor.js";
import { KnowledgeSourceError } from "./httpClient.js";
import {
  buildCacheKey,
  canonicalizeTopic,
  clearKnowledgeCache,
  getCachedSources,
  setCachedSources,
} from "./sourceCache.js";
import { listAdapters, registerAdapter, selectAdapters } from "./sourceRegistry.js";
import { evaluateSourceRelevance, rankAndDeduplicateSources } from "./sourceScoring.js";

registerAdapter(mdnAdapter);
registerAdapter(officialDocsAdapter);
registerAdapter(githubAdapter);
registerAdapter(educationalResourcesAdapter);

export {
  KnowledgeSourceError,
  clearKnowledgeCache,
  clearKnowledgeCache as clearKnowledgeSourceCache,
  evaluateSourceRelevance,
  extractDocumentationText,
  listAdapters,
  registerAdapter,
};

const CORE_LANGUAGES = new Set(["javascript", "python", "java", "sql"]);
const EXTENDED_LANGUAGES = new Set([...CORE_LANGUAGES, "nodejs", "cpp", "web"]);

export async function retrieveLearningSources(
  topic,
  language = "javascript",
  {
    preferredAdapters = [],
    forceRefresh = false,
    maxSources = 2,
    includeSecondary = false,
    multiLanguage = false,
  } = {}
) {
  const cleanTopic = canonicalizeTopic(topic);
  if (cleanTopic.length < 3) {
    throw new KnowledgeSourceError(
      "INVALID_SOURCE_REQUEST",
      "Enter a topic with at least three characters.",
      { status: 400 }
    );
  }

  const normalizedLang = String(language || "javascript").toLocaleLowerCase();
  const allowed = multiLanguage ? EXTENDED_LANGUAGES : CORE_LANGUAGES;
  if (!allowed.has(normalizedLang)) {
    throw new KnowledgeSourceError(
      "LANGUAGE_NOT_SUPPORTED",
      `Unsupported knowledge source language: ${language}.`,
      { status: 400 }
    );
  }

  const cacheKey = buildCacheKey(cleanTopic, normalizedLang, preferredAdapters);
  const fresh = getCachedSources(cacheKey, { forceRefresh });
  if (fresh) return fresh;

  const adapters = selectAdapters({ language: normalizedLang, preferredAdapters });
  const primaryOnly = !includeSecondary && preferredAdapters.length === 0;
  const activeAdapters = primaryOnly
    ? adapters.filter((adapter) => adapter.reliability === "official")
    : adapters;

  const collected = [];
  let lastError = null;

  for (const adapter of activeAdapters) {
    try {
      const results = await adapter.retrieve(cleanTopic, {
        language: normalizedLang,
        maxResults: maxSources,
      });
      collected.push(...results);
      if (collected.length >= maxSources && primaryOnly) break;
    } catch (error) {
      lastError = error;
      if (error instanceof KnowledgeSourceError && error.code === "SOURCE_RATE_LIMITED") {
        break;
      }
    }
  }

  const ranked = rankAndDeduplicateSources(collected, maxSources);
  if (!ranked.length) {
    const stale = getCachedSources(cacheKey, { allowStale: true });
    if (stale) {
      return {
        ...stale,
        retrievalWarning: "Serving cached documentation from the last 24 hours while live retrieval is unavailable.",
      };
    }
    if (lastError instanceof KnowledgeSourceError) {
      throw lastError;
    }
    throw new KnowledgeSourceError(
      "NO_RELEVANT_SOURCES",
      "No relevant official documentation was found for this topic.",
      { status: 404 }
    );
  }

  setCachedSources(cacheKey, ranked);
  return { sources: ranked, cache: "miss", retrievalWarning: null };
}

export async function discoverResources({ topic, language = "javascript", adapters = [], refresh = false }) {
  return retrieveLearningSources(topic, language, {
    preferredAdapters: adapters,
    forceRefresh: refresh,
    maxSources: 3,
    includeSecondary: true,
    multiLanguage: true,
  });
}
