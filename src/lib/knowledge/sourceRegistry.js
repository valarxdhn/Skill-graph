const adapters = new Map();

export function registerAdapter(adapter) {
  if (!adapter?.id || typeof adapter.retrieve !== "function") {
    throw new Error("Knowledge adapter must provide an id and retrieve() method.");
  }
  adapters.set(adapter.id, adapter);
  return adapter;
}

export function getAdapter(id) {
  return adapters.get(id) || null;
}

export function listAdapters() {
  return [...adapters.values()].map((adapter) => ({
    id: adapter.id,
    name: adapter.name,
    category: adapter.category,
    languages: adapter.languages,
    reliability: adapter.reliability,
    reliabilityScore: adapter.reliabilityScore,
  }));
}

export function selectAdapters({ language = "javascript", preferredAdapters = [] } = {}) {
  const normalizedLang = String(language || "javascript").toLocaleLowerCase();
  const list = [...adapters.values()].filter((adapter) => {
    if (preferredAdapters.length && !preferredAdapters.includes(adapter.id)) {
      return false;
    }
    return adapter.languages.includes("*") || adapter.languages.includes(normalizedLang);
  });

  return list.sort((a, b) => (b.reliabilityScore || 0) - (a.reliabilityScore || 0));
}
