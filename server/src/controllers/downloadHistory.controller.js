import mongoose from "mongoose";
import DownloadHistory from "../models/downloadHistory.model.js";
import Movie from "../models/movie.model.js";

// RECORD DOWNLOAD CLICK
export const createDownloadHistory = async (req, res) => {
    try {
        const { movieId } = req.body;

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

        const downloadHistory = await DownloadHistory.create({
            user: req.user._id,
            movie: movieId,
        });

        return res.status(201).json({
            success: true,
            message: "Download history recorded",
            data: downloadHistory,
        });
    } catch (error) {
        console.error("Create download history error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET USER DOWNLOAD HISTORY
export const getDownloadHistory = async (req, res) => {
    try {
        const downloadHistory = await DownloadHistory.find({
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
            .sort({ downloadedAt: -1 });

        const activeHistory = downloadHistory.filter(
            (entry) => entry.movie !== null,
        );

        return res.status(200).json({
            success: true,
            count: activeHistory.length,
            data: activeHistory,
        });
    } catch (error) {
        console.error("Get download history error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// DELETE DOWNLOAD HISTORY ENTRY
export const deleteDownloadHistory = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid history ID",
            });
        }

        const downloadHistory = await DownloadHistory.findOneAndDelete({
            _id: id,
            user: req.user._id,
        });

        if (!downloadHistory) {
            return res.status(404).json({
                success: false,
                message: "Download history not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Download history deleted",
        });
    } catch (error) {
        console.error("Delete download history error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
