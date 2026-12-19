import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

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

const app = express();

app.use(helmet());
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
    }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV === "development") 
{
    app.use(morgan("dev"));
}
app.use(cookieParser());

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
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/trending", trendingRoutes);

// console.log("Morgan middleware active:", process.env.NODE_ENV);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "BingeLoop API is running!",
    });
});

export default app;
