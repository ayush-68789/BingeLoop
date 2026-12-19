import test from "node:test";
import assert from "node:assert/strict";
import AnalyticsEvent from "../src/models/analyticsEvent.model.js";
import Movie from "../src/models/movie.model.js";
import { recordEvent, trending } from "../src/services/analytics.service.js";
import { eventSchema } from "../src/validations/analytics.validation.js";
import { createLinkSchema, updateLinkSchema } from "../src/validations/movieLinks.validation.js";
import { createMovieSchema } from "../src/validations/movie.validation.js";
import { submitEvent } from "../src/controllers/analytics.controller.js";
import { manageLinks } from "../src/controllers/movieLinks.controller.js";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
import Category from "../src/models/category.model.js";
import Watchlist from "../src/models/watchList.model.js";
import WatchHistory from "../src/models/watchHistory.model.js";
import DownloadHistory from "../src/models/downloadHistory.model.js";
import { getDashboard } from "../src/controllers/dashboard.controller.js";

const id = "507f1f77bcf86cd799439011";
function response() {
    return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
        cookie(name, value) { this.cookieValue = value; return this; },
    };
}

test("event validation accepts movie events and optional search movie", () => {
    for (const type of ["view", "watch", "download"]) {
        assert.equal(eventSchema.validate({ type, movie: id }).error, undefined);
        assert.ok(eventSchema.validate({ type }).error);
    }
    assert.equal(eventSchema.validate({ type: "search" }).error, undefined);
    assert.ok(eventSchema.validate({ type: "unknown" }).error);
    assert.ok(eventSchema.validate({ type: "view", movie: "bad" }).error);
});

test("link validation supports creation and partial updates", () => {
    assert.equal(createLinkSchema.validate({ provider: "Cinema", url: "https://example.com", quality: "1080p" }).value.isActive, true);
    assert.ok(createLinkSchema.validate({ provider: "Cinema", url: "https://example.com" }).error);
    assert.ok(createLinkSchema.validate({ provider: "Cinema" }).error);
    assert.ok(updateLinkSchema.validate({}).error);
    assert.equal(updateLinkSchema.validate({ isActive: false }).error, undefined);
});

test("movie sources retain separate quality and URL pairs", () => {
    const result = createMovieSchema.validate({
        title: "Example", description: "A film", poster: "https://example.com/poster.jpg",
        releaseYear: 2025, duration: 90, language: "English", director: "Example Director",
        categories: [id],
        downloadLinks: [
            { provider: "Direct", quality: "480p", url: "https://example.com/480" },
            { provider: "Direct", quality: "720p", url: "https://example.com/720" },
        ],
    });
    assert.equal(result.error, undefined);
    assert.equal(result.value.downloadLinks[0].quality, "480p");
    assert.equal(result.value.downloadLinks[1].url, "https://example.com/720");
});

test("event recording uses movie and actor and handles repeated events", async (t) => {
    t.mock.method(Movie, "exists", async () => ({ _id: id }));
    const create = t.mock.method(AnalyticsEvent, "create", async () => ({}));
    assert.deepEqual(await recordEvent("view", id, id, undefined), { recorded: true });
    assert.equal(create.mock.calls[0].arguments[0].actor, `user:${id}`);
    t.mock.method(AnalyticsEvent, "create", async () => { throw Object.assign(new Error(), { code: 11000 }); });
    assert.deepEqual(await recordEvent("view", id, id, undefined), { recorded: false });
});

test("missing movie does not record an event", async (t) => {
    t.mock.method(Movie, "exists", async () => null);
    const create = t.mock.method(AnalyticsEvent, "create", async () => ({}));
    assert.deepEqual(await recordEvent("view", id, undefined, "visitor"), { missing: true });
    assert.equal(create.mock.callCount(), 0);
});

test("anonymous submission creates a visitor and records a search", async (t) => {
    const create = t.mock.method(AnalyticsEvent, "create", async () => ({}));
    const res = response();
    await submitEvent({ cookies: {}, body: { type: "search" } }, res);
    assert.equal(res.statusCode, 200);
    assert.ok(res.cookieValue);
    assert.equal(create.mock.calls[0].arguments[0].visitor, res.cookieValue);
});

test("trending builds weighted daily and weekly aggregations and caches results", async (t) => {
    const aggregate = t.mock.method(AnalyticsEvent, "aggregate", async () => [{ title: "Example", score: 3 }]);
    const daily = await trending(24);
    assert.equal(daily[0].score, 3);
    await trending(24);
    await trending(168);
    assert.equal(aggregate.mock.callCount(), 2);
    const pipeline = aggregate.mock.calls[0].arguments[0];
    assert.equal(pipeline[5].$match["movie.isActive"], true);
    assert.equal(pipeline[7].$limit, 10);
});

test("link management adds and updates movie links", async (t) => {
    const link = { provider: "Cinema", url: "https://example.com", isActive: true };
    const links = [link];
    links.id = () => link;
    const movie = { streamingLinks: links, save: async () => {} };
    t.mock.method(Movie, "findById", async () => movie);
    const res = response();
    await manageLinks("streamingLinks", "add")({ params: { id }, body: link }, res);
    assert.equal(res.statusCode, 201);
    await manageLinks("streamingLinks", "update")({ params: { id, linkId: id }, body: { isActive: false } }, res);
    assert.equal(link.isActive, false);
});

test("dashboard combines counts and rankings", async (t) => {
    for (const model of [User, Movie, Category, Watchlist, WatchHistory, DownloadHistory, AnalyticsEvent]) {
        t.mock.method(model, "countDocuments", async () => 5);
    }
    for (const model of [User, Movie]) {
        t.mock.method(model, "find", () => ({
            select() { return this; }, sort() { return this; }, limit() { return this; },
            lean: async () => [],
        }));
    }
    for (const model of [WatchHistory, DownloadHistory, AnalyticsEvent]) {
        t.mock.method(model, "aggregate", async () => []);
    }
    const res = response();
    await getDashboard({}, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.users.total, 5);
    assert.equal(res.body.data.activity.downloadClicks, 5);
    assert.deepEqual(res.body.data.rankings.mostViewed, []);
});

test("application health and event validation routes respond", async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    try {
        const base = `http://127.0.0.1:${server.address().port}`;
        assert.equal((await fetch(`${base}/api/health`)).status, 200);
        const result = await fetch(`${base}/api/analytics/events`, {
            method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "view" }),
        });
        assert.equal(result.status, 400);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});

test("movie discovery applies query pagination", async (t) => {
    const count = t.mock.method(Movie, "countDocuments", async () => 15);
    let offset;
    const query = {
        select() { return this; }, populate() { return this; }, sort() { return this; },
        skip(value) { offset = value; return this; }, limit: async () => [{ title: "Example" }],
    };
    t.mock.method(Movie, "find", () => query);
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    try {
        const result = await fetch(`http://127.0.0.1:${server.address().port}/api/movies?page=2&limit=10&year=2020`);
        const body = await result.json();
        assert.equal(result.status, 200);
        assert.equal(body.totalPages, 2);
        assert.equal(offset, 10);
        assert.equal(count.mock.calls[0].arguments[0].releaseYear, 2020);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});
