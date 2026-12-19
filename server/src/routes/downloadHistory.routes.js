import express from "express";

import {
    createDownloadHistory,
    getDownloadHistory,
    deleteDownloadHistory,
} from "../controllers/downloadHistory.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";

import { createDownloadHistorySchema } from "../validations/downloadHistory.validation.js";

const router = express.Router();

// REQUIRE USER AUTHENTICATION
router.use(authenticateUser);

// GET DOWNLOAD HISTORY
router.get("/", getDownloadHistory);

// RECORD DOWNLOAD CLICK
router.post(
    "/",
    validateRequest(createDownloadHistorySchema),
    createDownloadHistory,
);

// DELETE DOWNLOAD HISTORY ENTRY
router.delete("/:id", deleteDownloadHistory);

export default router;