import mongoose from "mongoose";
import WatchHistory from "../models/watchHistory.model.js";
import Movie from "../models/movie.model.js";

// START WATCHING A MOVIE
export const createWatchHistory = async (req, res) => {
    try {
        const { movieId, progress } = req.body;

        if (!mongoose.isValidObjectId(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID",
            });
        }

        const movie = await Movie.findOne({
            _id: movieId,
            isActive: true,
        });

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found",
            });
        }

        let watchHistory = await WatchHistory.findOne({
            user: req.user._id,
            movie: movieId,
        });

        if (watchHistory) {
            watchHistory.progress = progress;
            watchHistory.lastWatchedAt = new Date();
            watchHistory.completed = progress === 100;

            await watchHistory.save();
        } else {
            watchHistory = await WatchHistory.create({
                user: req.user._id,
                movie: movieId,
                progress: progress,
                completed: progress === 100,
                lastWatchedAt: new Date(),
            });
        }

        return res.status(200).json({
            success: true,
            message: "Watch history updated",
            data: watchHistory,
        });
    } catch (error) {
        console.error("Create watch history error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET USER WATCH HISTORY
export const getWatchHistory = async (req, res) => {
    try {
        const watchHistory = await WatchHistory.find({
            user: req.user._id,
        })
            .populate({
                path: "movie",
                match: { isActive: true },
                select: "-streamingLinks -downloadLinks",
                populate: {
                    path: "categories",
                    select: "name slug",
                },
            })
            .sort({ lastWatchedAt: -1 });

        const activeHistory = watchHistory.filter(
            (entry) => entry.movie !== null,
        );

        return res.status(200).json({
            success: true,
            count: activeHistory.length,
            data: activeHistory,
        });
    } catch (error) {
        console.error("Get watch history error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// UPDATE WATCH PROGRESS
export const updateWatchProgress = async (req, res) => {
    try {
        const { movieId } = req.params;
        const { progress } = req.body;

        if (!mongoose.isValidObjectId(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID",
            });
        }

        const watchHistory = await WatchHistory.findOne({
            user: req.user._id,
            movie: movieId,
        });

        if (!watchHistory) {
            return res.status(404).json({
                success: false,
                message: "Watch history not found",
            });
        }

        watchHistory.progress = progress;
        watchHistory.completed = progress === 100;
        watchHistory.lastWatchedAt = new Date();

        await watchHistory.save();

        return res.status(200).json({
            success: true,
            message: "Watch progress updated",
            data: watchHistory,
        });
    } catch (error) {
        console.error("Update watch progress error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// DELETE WATCH HISTORY
export const deleteWatchHistory = async (req, res) => {
    try {
        const { movieId } = req.params;

        if (!mongoose.isValidObjectId(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID",
            });
        }

        const watchHistory = await WatchHistory.findOneAndDelete({
            user: req.user._id,
            movie: movieId,
        });

        if (!watchHistory) {
            return res.status(404).json({
                success: false,
                message: "Watch history not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Watch history deleted",
        });
    } catch (error) {
        console.error("Delete watch history error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
