import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
import Session from "../src/models/session.model.js";
import Movie from "../src/models/movie.model.js";
import Category from "../src/models/category.model.js";
import Watchlist from "../src/models/watchList.model.js";
import WatchHistory from "../src/models/watchHistory.model.js";
import DownloadHistory from "../src/models/downloadHistory.model.js";
import AnalyticsEvent from "../src/models/analyticsEvent.model.js";
import { resetAllRateLimiters } from "../src/middleware/rateLimit.middleware.js";
import { ensureAdminFromEnv } from "../src/config/bootstrapAdmin.js";

process.env.JWT_ACCESS_SECRET = "test_user_secret_long_enough_1234567890";
process.env.JWT_ADMIN_ACCESS_SECRET = "test_admin_secret_long_enough_0987654321";
process.env.JWT_ACCESS_EXPIRES_IN = "15m";
process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS = "7";
process.env.VISITOR_COOKIE_SECRET = "test_visitor_secret_1234567890";

const USER_ID = "507f1f77bcf86cd799439011";
const OTHER_USER_ID = "507f1f77bcf86cd799439022";
const ADMIN_ID = "507f1f77bcf86cd799439033";
const MOVIE_ID = "507f1f77bcf86cd799439044";
const CATEGORY_ID = "507f1f77bcf86cd799439055";

function signToken(payload, secret, options = {}) {
    return jwt.sign(payload, secret, { algorithm: "HS256", expiresIn: "15m", ...options });
}

async function withServer(fn) {
    resetAllRateLimiters();
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    try {
        const base = `http://127.0.0.1:${server.address().port}`;
        await fn(base);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
}

test("security headers, 404, malformed JSON, and oversized payload handling", async () => {
    await withServer(async (base) => {
        const health = await fetch(`${base}/api/health`);
        assert.equal(health.status, 200);
        assert.equal(health.headers.get("x-powered-by"), null);
        assert.equal(health.headers.get("x-content-type-options"), "nosniff");
        assert.equal(health.headers.get("referrer-policy"), "no-referrer");

        const notFound = await fetch(`${base}/api/does-not-exist`);
        assert.equal(notFound.status, 404);
        const notFoundBody = await notFound.json();
        assert.equal(notFoundBody.success, false);
        assert.equal(notFoundBody.stack, undefined);

        const badJson = await fetch(`${base}/api/auth/login`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{bad json",
        });
        assert.equal(badJson.status, 400);
        const badJsonBody = await badJson.json();
        assert.equal(badJsonBody.message, "Invalid JSON payload");

        const huge = await fetch(`${base}/api/auth/login`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: "a@b.com", password: "x".repeat(120 * 1024) }),
        });
        assert.equal(huge.status, 413);
    });
});

test("registration rejects admin role injection and creates user role only", async (t) => {
    t.mock.method(User, "findOne", async () => null);
    let createdData;
    t.mock.method(User, "create", async (data) => {
        createdData = data;
        return { _id: USER_ID, ...data };
    });

    await withServer(async (base) => {
        const roleInject = await fetch(`${base}/api/auth/register`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                name: "Attacker",
                email: "attacker@example.com",
                password: "Password123!",
                confirmPassword: "Password123!",
                role: "admin",
            }),
        });
        assert.equal(roleInject.status, 400);

        const valid = await fetch(`${base}/api/auth/register`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                name: "Alice",
                email: "alice@example.com",
                password: "Password123!",
                confirmPassword: "Password123!",
            }),
        });
        assert.equal(valid.status, 201);
        const body = await valid.json();
        assert.equal(body.data.role, "user");
        assert.equal(createdData.role, "user");
        assert.equal(body.data.password, undefined);
    });
});

test("NoSQL operator injection is blocked in body and query", async () => {
    await withServer(async (base) => {
        const bodyInjection = await fetch(`${base}/api/auth/login`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: { $ne: null }, password: "Password123!" }),
        });
        assert.equal(bodyInjection.status, 400);

        const queryInjection = await fetch(`${base}/api/movies?year[$gt]=2000`);
        assert.equal(queryInjection.status, 400);
    });
});

test("authentication enforces separate secrets, tokenType, active status, and tokenVersion", async (t) => {
    const userToken = signToken(
        { id: USER_ID, tokenType: "user", tokenVersion: 0 },
        process.env.JWT_ACCESS_SECRET,
    );
    const adminToken = signToken(
        { id: ADMIN_ID, tokenType: "admin", tokenVersion: 0 },
        process.env.JWT_ADMIN_ACCESS_SECRET,
    );
    const expiredToken = signToken(
        { id: USER_ID, tokenType: "user", tokenVersion: 0 },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "-1s" },
    );
    const wrongSecretAdminToken = signToken(
        { id: ADMIN_ID, tokenType: "admin", tokenVersion: 0 },
        process.env.JWT_ACCESS_SECRET,
    );

    t.mock.method(User, "findById", async (id) => {
        if (id === USER_ID) return { _id: USER_ID, role: "user", isActive: true, tokenVersion: 0, name: "U", email: "u@example.com" };
        if (id === ADMIN_ID) return { _id: ADMIN_ID, role: "admin", isActive: true, tokenVersion: 0, name: "A", email: "a@example.com" };
        return null;
    });

    await withServer(async (base) => {
        // Missing auth
        assert.equal((await fetch(`${base}/api/auth/me`)).status, 401);
        assert.equal((await fetch(`${base}/api/admin/dashboard`)).status, 401);

        // User token cannot access admin endpoints
        for (const [method, path] of [
            ["GET", "/api/admin/auth/me"],
            ["GET", "/api/admin/users"],
            ["GET", "/api/admin/dashboard"],
            ["POST", "/api/categories"],
            ["POST", "/api/movies"],
            ["POST", `/api/movies/${MOVIE_ID}/streaming-links`],
        ]) {
            const res = await fetch(`${base}${path}`, {
                method,
                headers: { authorization: `Bearer ${userToken}`, "content-type": "application/json" },
                body: method === "POST" ? JSON.stringify({}) : undefined,
            });
            assert.equal(res.status, 401, `Expected 401 for user token on ${method} ${path}`);
        }

        // Admin token cannot access user-only endpoints
        for (const [method, path] of [
            ["GET", "/api/auth/me"],
            ["GET", "/api/users/profile"],
            ["GET", "/api/watchlist"],
            ["GET", "/api/watch-history"],
            ["GET", "/api/download-history"],
            ["POST", "/api/analytics/events/authenticated"],
        ]) {
            const res = await fetch(`${base}${path}`, {
                method,
                headers: { authorization: `Bearer ${adminToken}`, "content-type": "application/json" },
                body: method === "POST" ? JSON.stringify({ type: "search" }) : undefined,
            });
            assert.equal(res.status, 401, `Expected 401 for admin token on ${method} ${path}`);
        }

        // Expired token & wrong secret token
        assert.equal(
            (await fetch(`${base}/api/auth/me`, { headers: { authorization: `Bearer ${expiredToken}` } })).status,
            401,
        );
        assert.equal(
            (await fetch(`${base}/api/admin/auth/me`, { headers: { authorization: `Bearer ${wrongSecretAdminToken}` } })).status,
            401,
        );

        // Admin token succeeds on admin endpoints (e.g. /api/admin/auth/me and /api/categories POST)
        assert.equal(
            (await fetch(`${base}/api/admin/auth/me`, { headers: { authorization: `Bearer ${adminToken}` } })).status,
            200,
        );
    });
});

test("inactive account and stale tokenVersion are rejected", async (t) => {
    const token = signToken(
        { id: USER_ID, tokenType: "user", tokenVersion: 0 },
        process.env.JWT_ACCESS_SECRET,
    );

    t.mock.method(User, "findById", async () => ({
        _id: USER_ID,
        role: "user",
        isActive: false,
        tokenVersion: 1,
    }));

    await withServer(async (base) => {
        const res = await fetch(`${base}/api/auth/me`, {
            headers: { authorization: `Bearer ${token}` },
        });
        assert.equal(res.status, 401);
    });
});

test("refresh token reuse detection revokes all user sessions", async (t) => {
    let deletedManyFilter;
    t.mock.method(Session, "findOne", (query) => {
        if (query.usedRefreshTokenHashes) {
            return Promise.resolve({ _id: "sess1", user: USER_ID, tokenType: "user" });
        }
        return { select: async () => null };
    });
    t.mock.method(Session, "deleteMany", async (filter) => {
        deletedManyFilter = filter;
        return { deletedCount: 2 };
    });

    await withServer(async (base) => {
        const res = await fetch(`${base}/api/auth/refresh`, {
            method: "POST",
            headers: { cookie: "refreshToken=reused-token-value" },
        });
        assert.equal(res.status, 401);
        const body = await res.json();
        assert.match(body.message, /reuse detected/i);
        assert.deepEqual(deletedManyFilter, { user: USER_ID, tokenType: "user" });
    });
});

test("password change increments tokenVersion and revokes all sessions", async (t) => {
    const hash = await bcrypt.hash("OldPass123!", 10);
    const userDoc = {
        _id: USER_ID,
        role: "user",
        isActive: true,
        tokenVersion: 0,
        password: hash,
        save: async () => {},
    };
    t.mock.method(User, "findById", (id) => {
        const doc = id === USER_ID ? userDoc : null;
        return {
            select: async () => doc,
            then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
        };
    });
    let sessionDeleteFilter;
    t.mock.method(Session, "deleteMany", async (filter) => {
        sessionDeleteFilter = filter;
        return { deletedCount: 1 };
    });

    const token = signToken(
        { id: USER_ID, tokenType: "user", tokenVersion: 0 },
        process.env.JWT_ACCESS_SECRET,
    );

    await withServer(async (base) => {
        const res = await fetch(`${base}/api/users/profile/change-password`, {
            method: "PATCH",
            headers: {
                authorization: `Bearer ${token}`,
                "content-type": "application/json",
            },
            body: JSON.stringify({
                currentPassword: "OldPass123!",
                newPassword: "NewPass456!",
            }),
        });
        assert.equal(res.status, 200);
        assert.equal(userDoc.tokenVersion, 1);
        assert.deepEqual(sessionDeleteFilter, { user: USER_ID });

        // Old access token is now rejected because tokenVersion incremented
        const meRes = await fetch(`${base}/api/auth/me`, {
            headers: { authorization: `Bearer ${token}` },
        });
        assert.equal(meRes.status, 401);
    });
});

test("admin cannot deactivate or delete the last active administrator", async (t) => {
    const adminToken = signToken(
        { id: ADMIN_ID, tokenType: "admin", tokenVersion: 0 },
        process.env.JWT_ADMIN_ACCESS_SECRET,
    );
    t.mock.method(User, "findById", async (id) => {
        if (id === ADMIN_ID) return { _id: ADMIN_ID, role: "admin", isActive: true, tokenVersion: 0 };
        if (id === OTHER_USER_ID) return { _id: OTHER_USER_ID, role: "admin", isActive: true, tokenVersion: 0, save: async () => {} };
        return null;
    });
    t.mock.method(User, "countDocuments", async () => 0);

    await withServer(async (base) => {
        const res = await fetch(`${base}/api/admin/users/${OTHER_USER_ID}/status`, {
            method: "PATCH",
            headers: {
                authorization: `Bearer ${adminToken}`,
                "content-type": "application/json",
            },
            body: JSON.stringify({ isActive: false }),
        });
        assert.equal(res.status, 400);
        const body = await res.json();
        assert.match(body.message, /last active administrator/i);

        const delRes = await fetch(`${base}/api/admin/users/${OTHER_USER_ID}`, {
            method: "DELETE",
            headers: { authorization: `Bearer ${adminToken}` },
        });
        assert.equal(delRes.status, 400);
    });
});

test("user data isolation (IDOR) scopes watchlist, watch history, and download history to req.user._id", async (t) => {
    const userToken = signToken(
        { id: USER_ID, tokenType: "user", tokenVersion: 0 },
        process.env.JWT_ACCESS_SECRET,
    );
    t.mock.method(User, "findById", async () => ({
        _id: USER_ID,
        role: "user",
        isActive: true,
        tokenVersion: 0,
    }));

    let watchlistDeleteQuery;
    t.mock.method(Watchlist, "findOneAndDelete", async (q) => {
        watchlistDeleteQuery = q;
        return null;
    });
    let watchHistoryQuery;
    t.mock.method(WatchHistory, "findOne", async (q) => {
        watchHistoryQuery = q;
        return null;
    });
    let downloadDeleteQuery;
    t.mock.method(DownloadHistory, "findOneAndDelete", async (q) => {
        downloadDeleteQuery = q;
        return null;
    });

    await withServer(async (base) => {
        const wl = await fetch(`${base}/api/watchlist/${MOVIE_ID}`, {
            method: "DELETE",
            headers: { authorization: `Bearer ${userToken}` },
        });
        assert.equal(wl.status, 404);
        assert.equal(String(watchlistDeleteQuery.user), USER_ID);

        const wh = await fetch(`${base}/api/watch-history/${MOVIE_ID}`, {
            method: "PATCH",
            headers: {
                authorization: `Bearer ${userToken}`,
                "content-type": "application/json",
            },
            body: JSON.stringify({ progress: 50 }),
        });
        assert.equal(wh.status, 404);
        assert.equal(String(watchHistoryQuery.user), USER_ID);

        const dh = await fetch(`${base}/api/download-history/${OTHER_USER_ID}`, {
            method: "DELETE",
            headers: { authorization: `Bearer ${userToken}` },
        });
        assert.equal(dh.status, 404);
        assert.equal(String(downloadDeleteQuery.user), USER_ID);
    });
});

test("movie and link validation rejects javascript: and data: URLs and invalid linkId", async (t) => {
    const adminToken = signToken(
        { id: ADMIN_ID, tokenType: "admin", tokenVersion: 0 },
        process.env.JWT_ADMIN_ACCESS_SECRET,
    );
    t.mock.method(User, "findById", async () => ({
        _id: ADMIN_ID,
        role: "admin",
        isActive: true,
        tokenVersion: 0,
    }));

    await withServer(async (base) => {
        const badMovie = await fetch(`${base}/api/movies`, {
            method: "POST",
            headers: {
                authorization: `Bearer ${adminToken}`,
                "content-type": "application/json",
            },
            body: JSON.stringify({
                title: "XSS Movie",
                slug: "xss-movie",
                description: "Desc",
                poster: "javascript:alert(1)",
                releaseYear: 2024,
                duration: 120,
                language: "English",
                categories: [CATEGORY_ID],
                director: "Dir",
            }),
        });
        assert.equal(badMovie.status, 400);

        const badLink = await fetch(`${base}/api/movies/${MOVIE_ID}/streaming-links`, {
            method: "POST",
            headers: {
                authorization: `Bearer ${adminToken}`,
                "content-type": "application/json",
            },
            body: JSON.stringify({
                provider: "Bad",
                url: "data:text/html,<script>alert(1)</script>",
            }),
        });
        assert.equal(badLink.status, 400);

        const badLinkId = await fetch(`${base}/api/movies/${MOVIE_ID}/streaming-links/not-an-id`, {
            method: "DELETE",
            headers: { authorization: `Bearer ${adminToken}` },
        });
        assert.equal(badLinkId.status, 400);
    });
});

test("analytics ignores forged visitor cookies and rate-limits repeated submissions", async (t) => {
    const recordedVisitors = [];
    t.mock.method(AnalyticsEvent, "create", async (doc) => {
        recordedVisitors.push(doc.visitor);
        return doc;
    });

    await withServer(async (base) => {
        const forgedUuid = "11111111-1111-4111-8111-111111111111";
        const first = await fetch(`${base}/api/analytics/events`, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                cookie: `bingeloopVisitor=${forgedUuid}`,
            },
            body: JSON.stringify({ type: "search" }),
        });
        assert.equal(first.status, 200);
        assert.notEqual(recordedVisitors[0], forgedUuid);

        // Exhaust analytics rate limit (30/min)
        let lastStatus = 200;
        for (let i = 0; i < 31; i++) {
            const res = await fetch(`${base}/api/analytics/events`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ type: "search" }),
            });
            lastStatus = res.status;
            if (lastStatus === 429) break;
        }
        assert.equal(lastStatus, 429);
    });
});

test("env-configured ADMIN_EMAIL and ADMIN_PASSWORD bootstrap admin and restrict admin login", async (t) => {
    process.env.ADMIN_EMAIL = "owner@example.com";
    process.env.ADMIN_PASSWORD = "OwnerPassword123!";
    try {
        t.mock.method(User, "findOne", () => ({ select: async () => null }));
        let createdAdmin;
        t.mock.method(User, "create", async (data) => {
            createdAdmin = data;
            return data;
        });

        await ensureAdminFromEnv();
        assert.equal(createdAdmin.email, "owner@example.com");
        assert.equal(createdAdmin.role, "admin");
        assert.notEqual(createdAdmin.password, "OwnerPassword123!");
        assert.equal(await bcrypt.compare("OwnerPassword123!", createdAdmin.password), true);

        // Other admin email is blocked when ADMIN_EMAIL is set
        const otherHash = await bcrypt.hash("OtherPass123!", 10);
        t.mock.method(User, "findOne", () => ({
            select: async () => ({
                _id: ADMIN_ID,
                email: "other-admin@example.com",
                password: otherHash,
                role: "admin",
                isActive: true,
            }),
        }));

        await withServer(async (base) => {
            const res = await fetch(`${base}/api/admin/auth/login`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    email: "other-admin@example.com",
                    password: "OtherPass123!",
                }),
            });
            assert.equal(res.status, 403);
        });
    } finally {
        delete process.env.ADMIN_EMAIL;
        delete process.env.ADMIN_PASSWORD;
    }
});
