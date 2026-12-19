import mongoose from "mongoose";
import Movie from "../models/movie.model.js";
import Category from "../models/category.model.js";

// CREATE MOVIE
export const createMovie = async (req, res) => {
    try {
        const {
            title,
            description,
            poster,
            backdrop,
            releaseYear,
            duration,
            language,
            categories,
            cast,
            director,
            quality,
            streamingLinks,
            downloadLinks,
        } = req.body;

        // Check whether all selected categories exist and are active
        const existingCategories = await Category.find({
            _id: { $in: categories },
            isActive: true,
        });

        if (existingCategories.length !== categories.length) {
            return res.status(400).json({
                success: false,
                message: "One or more categories are invalid or inactive",
            });
        }

        // Create the movie
        const movie = await Movie.create({
            title,
            description,
            poster,
            backdrop,
            releaseYear,
            duration,
            language,
            categories,
            cast,
            director,
            quality,
            streamingLinks,
            downloadLinks,
            createdBy: req.user._id,
        });

        return res.status(201).json({
            success: true,
            message: "Movie created successfully",
            data: movie,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A movie with this title already exists",
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Create movie error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET ALL ACTIVE MOVIES

export const getMovies = async (req, res) => {
    try {
        const { search, category, year, language, quality, sort, page, limit } =
            res.locals.validatedQuery || req.query;

        // Build movie filters
        const filters = {
            isActive: true,
        };

        // Search by movie title or description
        if (search) {
            filters.$text = {
                $search: search,
            };
        }

        // Filter by category ID
        if (category) {
            if (!mongoose.isValidObjectId(category)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID",
                });
            }

            filters.categories = category;
        }

        // Filter by release year
        if (year) {
            const releaseYear = Number(year);

            if (!Number.isInteger(releaseYear) || releaseYear < 1888) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid release year",
                });
            }

            filters.releaseYear = releaseYear;
        }

        // Filter by language
        if (language) {
            filters.language = language;
        }

        // Filter by quality
        if (quality) {
            filters.quality = quality;
        }

        // Pagination
        const currentPage = Number(page) || 1;
        const moviesPerPage = Number(limit) || 12;

        if (
            !Number.isInteger(currentPage) ||
            !Number.isInteger(moviesPerPage) ||
            currentPage < 1 ||
            moviesPerPage < 1 ||
            moviesPerPage > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid page or limit value",
            });
        }

        const skip = (currentPage - 1) * moviesPerPage;

        // Sorting
        let sortOption = { createdAt: -1 };

        if (sort === "newest") {
            sortOption = { createdAt: -1 };
        } else if (sort === "oldest") {
            sortOption = { createdAt: 1 };
        } else if (sort === "title") {
            sortOption = { title: 1 };
        } else if (sort === "releaseYear") {
            sortOption = { releaseYear: -1 };
        }

        // Get total matching movies
        const totalMovies = await Movie.countDocuments(filters);

        // Get movies for current page
        const movies = await Movie.find(filters)
            .select("-streamingLinks -downloadLinks -createdBy")
            .populate("categories", "name")
            .sort(sortOption)
            .skip(skip)
            .limit(moviesPerPage);

        return res.status(200).json({
            success: true,
            count: movies.length,
            totalMovies,
            currentPage,
            totalPages: Math.ceil(totalMovies / moviesPerPage),
            data: movies,
        });
    } catch (error) {
        console.error("Get movies error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET MOVIE BY ID
export const getMovieById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid movie ID" });

        const movie = await Movie.findOne({
            _id: id,
            isActive: true,
        }).populate("categories", "name");

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found",
            });
        }

        // Convert the movie document into a normal JavaScript object
        const movieData = movie.toObject();
        delete movieData.createdBy;

        // Only return active streaming and download links
        movieData.streamingLinks = movieData.streamingLinks.filter(
            (link) => link.isActive,
        );

        movieData.downloadLinks = movieData.downloadLinks.filter(
            (link) => link.isActive,
        );

        return res.status(200).json({
            success: true,
            data: movieData,
        });
    } catch (error) {
        console.error("Get movie error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const updateMovie = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID",
            });
        }

        const movie = await Movie.findOne({
            _id: id,
            isActive: true,
        });

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found",
            });
        }

        // Check categories if they are being updated
        if (req.body.categories !== undefined) {
            const existingCategories = await Category.find({
                _id: { $in: req.body.categories },
                isActive: true,
            });

            if (existingCategories.length !== req.body.categories.length) {
                return res.status(400).json({
                    success: false,
                    message: "One or more categories are invalid or inactive",
                });
            }
        }

        // Update only fields provided by the admin
        if (req.body.title !== undefined) movie.title = req.body.title;
        if (req.body.description !== undefined)
            movie.description = req.body.description;
        if (req.body.poster !== undefined) movie.poster = req.body.poster;
        if (req.body.backdrop !== undefined) movie.backdrop = req.body.backdrop;
        if (req.body.releaseYear !== undefined)
            movie.releaseYear = req.body.releaseYear;
        if (req.body.duration !== undefined) movie.duration = req.body.duration;
        if (req.body.language !== undefined) movie.language = req.body.language;
        if (req.body.categories !== undefined)
            movie.categories = req.body.categories;
        if (req.body.cast !== undefined) movie.cast = req.body.cast;
        if (req.body.director !== undefined) movie.director = req.body.director;
        if (req.body.quality !== undefined) movie.quality = req.body.quality;
        if (req.body.streamingLinks !== undefined)
            movie.streamingLinks = req.body.streamingLinks;
        if (req.body.downloadLinks !== undefined)
            movie.downloadLinks = req.body.downloadLinks;
        if (req.body.isActive !== undefined) movie.isActive = req.body.isActive;

        await movie.save();

        return res.status(200).json({
            success: true,
            message: "Movie updated successfully",
            data: movie,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A movie with this title already exists",
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Update movie error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const deleteMovie = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID",
            });
        }

        const movie = await Movie.findOneAndUpdate(
            { _id: id, isActive: true },
            { isActive: false },
            { new: true },
        );

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Movie deleted successfully",
        });
    } catch (error) {
        console.error("Delete movie error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
