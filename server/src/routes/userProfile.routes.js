import express from "express";

import {
    getUserProfile,
    updateUserProfile,
    changeUserPassword,
} from "../controllers/userProfile.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";
import { passwordChangeLimiter } from "../middleware/rateLimit.middleware.js";

import {
    updateProfileSchema,
    changePasswordSchema,
} from "../validations/userProfile.validation.js";

const router = express.Router();

// REQUIRE AUTHENTICATION
router.use(authenticateUser);

// GET USER PROFILE
router.get("/", getUserProfile);

// UPDATE USER PROFILE
router.patch("/", validateRequest(updateProfileSchema), updateUserProfile);

// CHANGE PASSWORD
router.patch(
    "/change-password",
    passwordChangeLimiter,
    validateRequest(changePasswordSchema),
    changeUserPassword,
);

export default router;