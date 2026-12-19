import mongoose from "mongoose";
import Watchlist from "../models/watchList.model.js";
import Movie from "../models/movie.model.js";

// ADD MOVIE TO WATCHLIST
export const addToWatchlist = async (req, res) => {
    try {
        const { movieId } = req.body;

        // Check whether movie ID is valid
        if (!mongoose.isValidObjectId(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID",
            });
        }

        // Check whether movie exists and is active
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

        // Check whether movie is already in watchlist
        const existingEntry = await Watchlist.findOne({
            user: req.user._id,
            movie: movieId,
        });

        if (existingEntry) {
            return res.status(409).json({
                success: false,
                message: "Movie is already in your watchlist",
            });
        }

        const watchlistEntry = await Watchlist.create({
            user: req.user._id,
            movie: movieId,
        });

        return res.status(201).json({
            success: true,
            message: "Movie added to watchlist",
            data: watchlistEntry,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Movie is already in your watchlist",
            });
        }

        console.error("Add watchlist error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET USER WATCHLIST
export const getWatchlist = async (req, res) => {
    try {
        const watchlist = await Watchlist.find({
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
            .sort({ createdAt: -1 });

        // Remove entries whose movies are inactive
        const activeWatchlist = watchlist.filter(
            (entry) => entry.movie !== null,
        );

        return res.status(200).json({
            success: true,
            count: activeWatchlist.length,
            data: activeWatchlist,
        });
    } catch (error) {
        console.error("Get watchlist error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// REMOVE MOVIE FROM WATCHLIST
export const removeFromWatchlist = async (req, res) => {
    try {
        const { movieId } = req.params;

        if (!mongoose.isValidObjectId(movieId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID",
            });
        }

        const watchlistEntry = await Watchlist.findOneAndDelete({
            user: req.user._id,
            movie: movieId,
        });

        if (!watchlistEntry) {
            return res.status(404).json({
                success: false,
                message: "Movie not found in your watchlist",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Movie removed from watchlist",
        });
    } catch (error) {
        console.error("Remove watchlist error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
