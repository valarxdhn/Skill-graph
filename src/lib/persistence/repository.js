export class PersistenceError extends Error {
  constructor(code, message, cause) {
    super(message, { cause });
    this.name = "PersistenceError";
    this.code = code;
  }
}

/**
 * Contract for student learning persistence adapters.
 * Current implementation uses browser localStorage; future server adapters
 * (PostgreSQL / Supabase) must implement these exact async operations.
 */
export function createLearningRepository(adapter) {
  const required = ["loadState", "saveState", "clearState", "getMode"];
  for (const method of required) {
    if (typeof adapter?.[method] !== "function") {
      throw new PersistenceError(
        "INVALID_ADAPTER",
        `Persistence adapter must implement ${method}().`
      );
    }
  }

  return {
    getMode: () => adapter.getMode(),
    loadState: () => adapter.loadState(),
    saveState: (state) => adapter.saveState(state),
    clearState: () => adapter.clearState(),
  };
}
