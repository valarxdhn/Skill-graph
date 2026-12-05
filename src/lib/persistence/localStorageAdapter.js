import { clearAppState, loadAppState, saveAppState } from "../storage.js";

export const localStoragePersistenceAdapter = {
  getMode() {
    return "browser-local-storage";
  },
  async loadState() {
    return loadAppState();
  },
  async saveState(state) {
    return saveAppState(state);
  },
  async clearState() {
    return clearAppState();
  },
};
