import test from "node:test";
import assert from "node:assert/strict";
import Movie from "../src/models/movie.model.js";
import { featuredCatalog, resolveCatalog } from "../src/services/catalog.service.js";
import { createCatalogSchema, updateCatalogSchema } from "../src/validations/catalog.validation.js";

const first = "507f1f77bcf86cd799439011";
const second = "507f1f77bcf86cd799439012";
const category = "507f1f77bcf86cd799439013";

function query(data) {
    return {
        select() { return this; }, populate() { return this; }, sort() { return this; }, limit() { return this; },
        lean() { return Promise.resolve(data); },
    };
}

test("featured catalog retains existing defaults and saved visibility", () => {
    assert.equal(featuredCatalog().title, "Featured Movies & Series");
    const result = featuredCatalog({ featuredCatalog: { title: "Featured", isActive: false, position: 3, limit: 8 } });
    assert.equal(result.isActive, false);
    assert.equal(result.position, 3);
    assert.equal(result.limit, 8);
});

test("mixed catalogs keep manual order and fill from selected categories without duplicates", async (t) => {
    const find = t.mock.method(Movie, "find", (filter) => {
        if (filter.categories) {
            assert.deepEqual(filter.categories.$in, [category]);
            assert.deepEqual(filter._id.$nin, [second, first]);
            return query([{ _id: "automatic" }]);
        }
        return query([{ _id: first }, { _id: second }]);
    });
    const result = await resolveCatalog({ mode: "mixed", movies: [second, first], categories: [category], limit: 3 });
    assert.deepEqual(result.movies.map((movie) => movie._id), [second, first, "automatic"]);
    assert.equal(find.mock.callCount(), 2);
});

test("category catalogs resolve from current movie categories", async (t) => {
    t.mock.method(Movie, "find", (filter) => {
        assert.equal(filter.isActive, true);
        assert.deepEqual(filter.categories.$in, [category]);
        return query([{ _id: first }]);
    });
    const result = await resolveCatalog({ mode: "category", categories: [category], limit: 12 });
    assert.equal(result.movies[0]._id, first);
});

test("catalog forms accept manual and automatic selections", () => {
    assert.equal(createCatalogSchema.validate({ title: "Horror", mode: "category", categories: [category] }).error, undefined);
    assert.equal(updateCatalogSchema.validate({ mode: "manual", movies: [first, second] }).error, undefined);
});

test("catalog ordering prioritizes eligible movies and excludes removed titles", async (t) => {
    t.mock.method(Movie, "find", (filter) => {
        if (filter.$and?.some((part) => part._id?.$in)) return query([{ _id: second }]);
        assert.ok(filter._id.$nin.includes(first));
        return query([{ _id: "other" }]);
    });
    const result = await resolveCatalog({
        mode: "category", categories: [category], movieOrder: [second], excludedMovies: [first], limit: 3,
    });
    assert.deepEqual(result.movies.map((movie) => movie._id), [second, "other"]);
});

test("featured catalogs support category exclusions and manual selection", async (t) => {
    t.mock.method(Movie, "find", () => query([
        { _id: first, categories: [category] }, { _id: second, categories: [] },
    ]));
    const result = await resolveCatalog({
        mode: "featured", selectionMode: "manual", movies: [first, second],
        hiddenCategories: [category], limit: 12,
    });
    assert.deepEqual(result.movies.map((movie) => movie._id), [second]);
});
