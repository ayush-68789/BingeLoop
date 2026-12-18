import Movie from "../models/movie.model.js";
import Category from "../models/category.model.js";

// CREATE MOVIE
export const createMovie = async (req, res) => {
    try {
        const {
            title,
            slug,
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
            slug,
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
                message: "A movie with this slug already exists",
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
        const movies = await Movie.find({ isActive: true })
            .select("-streamingLinks -downloadLinks")
            .populate("categories", "name slug")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: movies.length,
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

// GET MOVIE BY SLUG
export const getMovieBySlug = async (req, res) => {
    try {
        const { slug } = req.params;

        const movie = await Movie.findOne({
            slug,
            isActive: true,
        }).populate("categories", "name slug");

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found",
            });
        }

        // Convert the movie document into a normal JavaScript object
        const movieData = movie.toObject();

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
        if (req.body.slug !== undefined) movie.slug = req.body.slug;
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
                message: "A movie with this slug already exists",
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
