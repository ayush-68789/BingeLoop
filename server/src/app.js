import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";

import categoryRoutes from "./routes/category.routes.js";
import authRoutes from "./routes/auth.routes.js";
import movieRoutes from "./routes/movie.routes.js";
import watchlistRoutes from "./routes/watchListRoutes.js";
import watchHistoryRoutes from "./routes/watchHistory.routes.js";
import downloadHistoryRoutes from "./routes/downloadHistory.routes.js";
import userProfileRoutes from "./routes/userProfile.routes.js";
import adminAuthRoutes from "./routes/adminAuth.routes.js";
import adminUserRoutes from "./routes/adminUser.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import analyticsRoutes, { trendingRoutes } from "./routes/analytics.routes.js";
import movieLinksRoutes from "./routes/movieLinks.routes.js";
import posterUploadRoutes from "./routes/posterUpload.routes.js";
import siteSettingsRoutes from "./routes/siteSettings.routes.js";
import { publicCatalogRoutes, adminCatalogRoutes } from "./routes/catalog.routes.js";
import { rejectMongoOperators } from "./middleware/sanitize.middleware.js";
import { apiLimiter } from "./middleware/rateLimit.middleware.js";

const app = express();

app.disable("x-powered-by");

app.use(
    helmet({
        referrerPolicy: { policy: "no-referrer" },
    }),
);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }),
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

if (process.env.NODE_ENV === "development") {
    app.use(morgan("dev"));
}

app.use(cookieParser());
app.use(rejectMongoOperators);
app.use("/api", apiLimiter);

app.use("/api/categories", categoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/movies", movieLinksRoutes);
app.use("/api/watchlist", watchlistRoutes);
app.use("/api/watch-history", watchHistoryRoutes);
app.use("/api/download-history", downloadHistoryRoutes);
app.use("/api/users/profile", userProfileRoutes);
app.use("/api/admin/auth", adminAuthRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/posters", posterUploadRoutes);
app.use("/api/site-settings", siteSettingsRoutes);
app.use("/api/catalogs", publicCatalogRoutes);
app.use("/api/admin/catalogs", adminCatalogRoutes);
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/trending", trendingRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "BingeLoop API is running!",
    });
});

if (process.env.SERVE_CLIENT === "true") {
    const clientDist = fileURLToPath(new URL("../../client/dist/", import.meta.url));
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
        if (req.method === "GET" && !req.path.startsWith("/api/") && req.accepts("html")) {
            return res.sendFile(path.join(clientDist, "index.html"));
        }
        next();
    });
}

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

app.use((err, req, res, _next) => {
    if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload",
        });
    }

    if (err?.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request payload too large",
        });
    }

    if (err?.message === "Not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed",
        });
    }

    console.error("Unhandled server error:", err?.message || err);

    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
});

export default app;
