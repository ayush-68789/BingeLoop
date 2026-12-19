import test from "node:test";
import assert from "node:assert/strict";
import Movie from "../src/models/movie.model.js";
import Category from "../src/models/category.model.js";
import User from "../src/models/user.model.js";
import Watchlist from "../src/models/watchList.model.js";
import WatchHistory from "../src/models/watchHistory.model.js";
import DownloadHistory from "../src/models/downloadHistory.model.js";
import { createCategory } from "../src/controllers/category.controller.js";
import { getMovieBySlug } from "../src/controllers/movie.controller.js";
import { addToWatchlist } from "../src/controllers/watchList.controller.js";
import { createWatchHistory, updateWatchProgress } from "../src/controllers/watchHistory.controller.js";
import { createDownloadHistory } from "../src/controllers/downloadHistory.controller.js";
import { updateUserProfile } from "../src/controllers/userProfile.controller.js";
import { getAllUsers } from "../src/controllers/adminUser.controller.js";

const id = "507f1f77bcf86cd799439011";
function response() {
    return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
    };
}

test("category creation returns the saved category", async (t) => {
    t.mock.method(Category, "create", async (data) => data);
    const res = response();
    await createCategory({ body: { name: "Drama", slug: "drama" } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.data.slug, "drama");
});

test("movie detail returns active links", async (t) => {
    t.mock.method(Movie, "findOne", () => ({
        populate: async () => ({ toObject: () => ({
            title: "Example", streamingLinks: [{ isActive: true }, { isActive: false }],
            downloadLinks: [],
        }) }),
    }));
    const res = response();
    await getMovieBySlug({ params: { slug: "example" } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.streamingLinks.length, 1);
});

test("watchlist addition records the movie", async (t) => {
    t.mock.method(Movie, "findOne", async () => ({ _id: id }));
    t.mock.method(Watchlist, "findOne", async () => null);
    t.mock.method(Watchlist, "create", async (data) => data);
    const res = response();
    await addToWatchlist({ user: { _id: id }, body: { movieId: id } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.data.movie, id);
});

test("watch history creates and updates progress", async (t) => {
    t.mock.method(Movie, "findOne", async () => ({ _id: id }));
    t.mock.method(WatchHistory, "findOne", async () => null);
    t.mock.method(WatchHistory, "create", async (data) => data);
    const res = response();
    await createWatchHistory({ user: { _id: id }, body: { movieId: id, progress: 25 } }, res);
    assert.equal(res.body.data.progress, 25);
});

test("progress update marks a completed watch", async (t) => {
    const entry = { save: async () => {} };
    t.mock.method(WatchHistory, "findOne", async () => entry);
    const res = response();
    await updateWatchProgress({ user: { _id: id }, params: { movieId: id }, body: { progress: 100 } }, res);
    assert.equal(res.body.data.completed, true);
});

test("download history records a click", async (t) => {
    t.mock.method(Movie, "findOne", async () => ({ _id: id }));
    t.mock.method(DownloadHistory, "create", async (data) => data);
    const res = response();
    await createDownloadHistory({ user: { _id: id }, body: { movieId: id } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.data.movie, id);
});

test("profile update saves the supplied name", async (t) => {
    const user = { name: "Old", email: "example@example.com", role: "user", save: async () => {} };
    t.mock.method(User, "findById", async () => user);
    const res = response();
    await updateUserProfile({ user: { _id: id }, body: { name: "New" } }, res);
    assert.equal(res.body.data.name, "New");
});

test("admin user listing returns pagination", async (t) => {
    t.mock.method(User, "countDocuments", async () => 13);
    const query = {
        select() { return this; }, sort() { return this; }, skip() { return this; },
        limit: async () => [{ name: "Example" }],
    };
    t.mock.method(User, "find", () => query);
    const res = response();
    await getAllUsers({ query: { page: 2, limit: 12 } }, res);
    assert.equal(res.body.data.pagination.totalPages, 2);
    assert.equal(res.body.data.pagination.currentPage, 2);
});
