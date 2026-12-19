import express from "express";

import {
    createMovie,
    getMovies,
    getMovieById,
    updateMovie,
    deleteMovie,
} from "../controllers/movie.controller.js";

import validateRequest from "../middleware/validateRequest.js";
import { movieQuerySchema } from "../validations/movie-query.validation.js";
import validateQuery from "../validations/validateQuery.js";

import {
    createMovieSchema,
    updateMovieSchema,
} from "../validations/movie.validation.js";

import {
    authenticateAdmin,
    authorizeAdmin,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// PUBLIC ROUTES
router.get("/", validateQuery(movieQuerySchema), getMovies);
router.get("/:id", getMovieById);

// ADMIN ROUTES
router.post(
    "/",
    authenticateAdmin,
    authorizeAdmin,
    validateRequest(createMovieSchema),
    createMovie,
);

router.patch(
    "/:id",
    authenticateAdmin,
    authorizeAdmin,
    validateRequest(updateMovieSchema),
    updateMovie,
);

router.delete("/:id", authenticateAdmin, authorizeAdmin, deleteMovie);

export default router;
