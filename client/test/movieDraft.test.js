import test from "node:test";
import assert from "node:assert/strict";
import { applyMovieDraft } from "../src/utils/movieDraft.js";

test("a matching movie displays draft changes without mutating the catalog", () => {
  const movie = { _id: "one", title: "Original", poster: "poster.jpg" };
  const result = applyMovieDraft(movie, { _id: "one", title: "Draft" });
  assert.deepEqual(result, { _id: "one", title: "Draft", poster: "poster.jpg" });
  assert.equal(movie.title, "Original");
});

test("other movies and missing drafts remain unchanged", () => {
  const movie = { _id: "one", title: "Original" };
  assert.equal(applyMovieDraft(movie, { _id: "two", title: "Draft" }), movie);
  assert.equal(applyMovieDraft(movie, null), movie);
});
