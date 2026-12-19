import express from "express";

import {
    createMovie,
    getMovies,
    getMovieBySlug,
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
    authenticateUser,
    authorizeAdmin,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// PUBLIC ROUTES
router.get("/", validateQuery(movieQuerySchema), getMovies);
router.get("/:slug", getMovieBySlug);

// ADMIN ROUTES
router.post(
    "/",
    authenticateUser,
    authorizeAdmin,
    validateRequest(createMovieSchema),
    createMovie,
);

router.patch(
    "/:id",
    authenticateUser,
    authorizeAdmin,
    validateRequest(updateMovieSchema),
    updateMovie,
);

router.delete("/:id", authenticateUser, authorizeAdmin, deleteMovie);

export default router;
