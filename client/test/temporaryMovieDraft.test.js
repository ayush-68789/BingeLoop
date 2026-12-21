import test from "node:test";
import assert from "node:assert/strict";
import { clearMovieDraft, DRAFT_LIFETIME, movieDraftKey, readMovieDraft, writeMovieDraft } from "../src/utils/temporaryMovieDraft.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

test("new and existing movie drafts can be restored independently", () => {
  const storage = memoryStorage();
  writeMovieDraft(storage, movieDraftKey(), { form: { title: "New" } }, 100);
  writeMovieDraft(storage, movieDraftKey("123"), { form: { title: "Edited" } }, 100);
  assert.equal(readMovieDraft(storage, movieDraftKey(), 200).form.title, "New");
  assert.equal(readMovieDraft(storage, movieDraftKey("123"), 200).form.title, "Edited");
  clearMovieDraft(storage, movieDraftKey());
  assert.equal(readMovieDraft(storage, movieDraftKey(), 200), null);
});

test("expired drafts are removed", () => {
  const storage = memoryStorage();
  const key = movieDraftKey();
  writeMovieDraft(storage, key, { form: { title: "Old" } }, 100);
  assert.equal(readMovieDraft(storage, key, 101 + DRAFT_LIFETIME), null);
  assert.equal(storage.getItem(key), null);
});
