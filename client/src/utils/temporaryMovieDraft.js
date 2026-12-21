const PREFIX = "bingeloop:movie-draft:";
export const DRAFT_LIFETIME = 24 * 60 * 60 * 1000;

export function movieDraftKey(id = "new") {
  return PREFIX + (id || "new");
}

export function readMovieDraft(storage, key, now = Date.now()) {
  try {
    const draft = JSON.parse(storage.getItem(key) || "null");
    if (!draft || !Number.isFinite(draft.savedAt) || now - draft.savedAt > DRAFT_LIFETIME) {
      storage.removeItem(key);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function writeMovieDraft(storage, key, data, now = Date.now()) {
  try {
    storage.setItem(key, JSON.stringify({ ...data, savedAt: now }));
    return true;
  } catch {
    return false;
  }
}

export function clearMovieDraft(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    // Storage may be unavailable in private browsing.
  }
}
