import express from "express";

import {
    createWatchHistory,
    getWatchHistory,
    updateWatchProgress,
    deleteWatchHistory,
} from "../controllers/watchHistory.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";

import {
    createWatchHistorySchema,
    updateWatchHistorySchema,
} from "../validations/watchHistory.validation.js";

const router = express.Router();

// Require authentication for all watch history routes
router.use(authenticateUser);

// GET USER WATCH HISTORY
router.get("/", getWatchHistory);

// START WATCHING A MOVIE
router.post("/", validateRequest(createWatchHistorySchema), createWatchHistory);

// UPDATE WATCH PROGRESS
router.patch(
    "/:movieId",
    validateRequest(updateWatchHistorySchema),
    updateWatchProgress,
);

// DELETE WATCH HISTORY
router.delete("/:movieId", deleteWatchHistory);

export default router;
