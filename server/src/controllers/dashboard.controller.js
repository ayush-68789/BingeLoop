import User from "../models/user.model.js";
import Movie from "../models/movie.model.js";
import Category from "../models/category.model.js";
import Watchlist from "../models/watchList.model.js";
import WatchHistory from "../models/watchHistory.model.js";
import DownloadHistory from "../models/downloadHistory.model.js";
import AnalyticsEvent from "../models/analyticsEvent.model.js";

async function rankHistory(Model) {
    return Model.aggregate([
        { $group: { _id: "$movie", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 10 },
        { $lookup: { from: Movie.collection.name, localField: "_id", foreignField: "_id", as: "movie" } },
        { $unwind: "$movie" },
        { $project: { _id: 0, count: 1, "movie.title": 1, "movie.poster": 1 } },
    ]);
}

async function rankViews() {
    return AnalyticsEvent.aggregate([
        { $match: { type: "view", movie: { $ne: null } } },
        { $group: { _id: "$movie", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 10 },
        { $lookup: { from: Movie.collection.name, localField: "_id", foreignField: "_id", as: "movie" } },
        { $unwind: "$movie" },
        { $project: { _id: 0, count: 1, "movie.title": 1, "movie.poster": 1 } },
    ]);
}

export async function getDashboard(req, res) {
    try {
        const [users, activeUsers, movies, activeMovies, categories, watchlistEntries,
            watchHistoryEntries, downloadHistoryEntries, recentUsers, recentMovies,
            mostWatched, mostDownloaded, newUsers, mostViewed, downloadClicks] = await Promise.all([
            User.countDocuments({ role: "user", deletedAt: null }), User.countDocuments({ role: "user", deletedAt: null, isActive: true }),
            Movie.countDocuments(), Movie.countDocuments({ isActive: true }),
            Category.countDocuments(), Watchlist.countDocuments(), WatchHistory.countDocuments(),
            DownloadHistory.countDocuments(),
            User.find({ role: "user", deletedAt: null }).select("name email isActive createdAt").sort({ createdAt: -1, _id: -1 }).limit(10).lean(),
            Movie.find().select("title poster isActive createdAt").sort({ createdAt: -1, _id: -1 }).limit(10).lean(),
            rankHistory(WatchHistory), rankHistory(DownloadHistory),
            User.countDocuments({ role: "user", deletedAt: null, createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
            rankViews(), AnalyticsEvent.countDocuments({ type: "download" }),
        ]);
        return res.status(200).json({
            success: true,
            data: {
                users: { total: users, active: activeUsers, inactive: users - activeUsers, newLast7Days: newUsers },
                movies: { total: movies, active: activeMovies, inactive: movies - activeMovies },
                categories: { total: categories },
                activity: { watchlistEntries, watchHistoryEntries, downloadHistoryEntries, downloadClicks },
                recentUsers, recentMovies,
                rankings: { mostWatched, mostDownloaded, mostViewed },
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to load dashboard" });
    }
}
