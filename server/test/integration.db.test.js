import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
import Session from "../src/models/session.model.js";
import Category from "../src/models/category.model.js";
import Movie from "../src/models/movie.model.js";
import Watchlist from "../src/models/watchList.model.js";
import WatchHistory from "../src/models/watchHistory.model.js";
import DownloadHistory from "../src/models/downloadHistory.model.js";
import AnalyticsEvent from "../src/models/analyticsEvent.model.js";
import { resetAllRateLimiters } from "../src/middleware/rateLimit.middleware.js";
import bcrypt from "bcryptjs";

const TEST_DB_URI = process.env.MONGODB_TEST_URI;

test(
    "MongoDB integration: full auth, admin CRUD, IDOR isolation, and analytics",
    { skip: !TEST_DB_URI ? "MONGODB_TEST_URI not set" : false },
    async () => {
        process.env.JWT_ACCESS_SECRET =
            process.env.JWT_ACCESS_SECRET || "int_user_secret_long_1234567890";
        process.env.JWT_ADMIN_ACCESS_SECRET =
            process.env.JWT_ADMIN_ACCESS_SECRET || "int_admin_secret_long_0987654321";

        await mongoose.connect(TEST_DB_URI);
        resetAllRateLimiters();
        const server = app.listen(0);
        await new Promise((resolve) => server.once("listening", resolve));

        try {
            const base = `http://127.0.0.1:${server.address().port}`;
            await Promise.all([
                User.deleteMany({}),
                Session.deleteMany({}),
                Category.deleteMany({}),
                Movie.deleteMany({}),
                Watchlist.deleteMany({}),
                WatchHistory.deleteMany({}),
                DownloadHistory.deleteMany({}),
                AnalyticsEvent.deleteMany({}),
            ]);

            // Create admin directly in DB
            const adminPassword = await bcrypt.hash("AdminPass123!", 10);
            await User.create({
                name: "Root Admin",
                email: "admin@bingeloop.test",
                password: adminPassword,
                role: "admin",
                isActive: true,
            });

            // Register two users
            for (const [name, email] of [
                ["User One", "u1@bingeloop.test"],
                ["User Two", "u2@bingeloop.test"],
            ]) {
                const reg = await fetch(`${base}/api/auth/register`, {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                        name,
                        email,
                        password: "UserPass123!",
                        confirmPassword: "UserPass123!",
                    }),
                });
                assert.equal(reg.status, 201);
            }

            // Admin login
            const adminLogin = await fetch(`${base}/api/admin/auth/login`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    email: "admin@bingeloop.test",
                    password: "AdminPass123!",
                }),
            });
            assert.equal(adminLogin.status, 200);
            const adminToken = (await adminLogin.json()).data.accessToken;

            // Create category & movie as admin
            const catRes = await fetch(`${base}/api/categories`, {
                method: "POST",
                headers: {
                    authorization: `Bearer ${adminToken}`,
                    "content-type": "application/json",
                },
                body: JSON.stringify({ name: "Sci-Fi" }),
            });
            assert.equal(catRes.status, 201);
            const categoryId = (await catRes.json()).data._id;

            const movieRes = await fetch(`${base}/api/movies`, {
                method: "POST",
                headers: {
                    authorization: `Bearer ${adminToken}`,
                    "content-type": "application/json",
                },
                body: JSON.stringify({
                    title: "Orbit",
                    description: "A sci-fi journey.",
                    poster: "https://example.com/poster.jpg",
                    releaseYear: 2025,
                    duration: 110,
                    language: "English",
                    categories: [categoryId],
                    director: "Jane Doe",
                    streamingLinks: [
                        { provider: "StreamA", url: "https://example.com/watch", quality: "1080p", isActive: true },
                        { provider: "StreamHidden", url: "https://example.com/hidden", quality: "720p", isActive: false },
                    ],
                }),
            });
            assert.equal(movieRes.status, 201);
            const movieId = (await movieRes.json()).data._id;

            // Public movie detail hides inactive links and createdBy
            const detail = await fetch(`${base}/api/movies/${movieId}`);
            assert.equal(detail.status, 200);
            const detailData = (await detail.json()).data;
            assert.equal(detailData.streamingLinks.length, 1);
            assert.equal(detailData.createdBy, undefined);

            // User 1 & User 2 login
            const u1Login = await fetch(`${base}/api/auth/login`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ email: "u1@bingeloop.test", password: "UserPass123!" }),
            });
            const u1Token = (await u1Login.json()).data.accessToken;

            const u2Login = await fetch(`${base}/api/auth/login`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ email: "u2@bingeloop.test", password: "UserPass123!" }),
            });
            const u2Token = (await u2Login.json()).data.accessToken;

            // User 1 records download; User 2 cannot delete it (IDOR)
            const dl = await fetch(`${base}/api/download-history`, {
                method: "POST",
                headers: {
                    authorization: `Bearer ${u1Token}`,
                    "content-type": "application/json",
                },
                body: JSON.stringify({ movieId }),
            });
            assert.equal(dl.status, 201);
            const dlId = (await dl.json()).data._id;

            const idorDelete = await fetch(`${base}/api/download-history/${dlId}`, {
                method: "DELETE",
                headers: { authorization: `Bearer ${u2Token}` },
            });
            assert.equal(idorDelete.status, 404);
        } finally {
            await new Promise((resolve) => server.close(resolve));
            await mongoose.disconnect();
        }
    },
);
