import express from "express";

import {
    addToWatchlist,
    getWatchlist,
    removeFromWatchlist,
} from "../controllers/watchList.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";

import { addToWatchlistSchema } from "../validations/watchList.validation.js";

const router = express.Router();

// All watchlist routes require authentication
router.use(authenticateUser);

router.get("/", getWatchlist);

router.post("/", validateRequest(addToWatchlistSchema), addToWatchlist);

router.delete("/:movieId", removeFromWatchlist);

export default router;