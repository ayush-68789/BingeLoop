import express from "express";

import {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    getCurrentUser,
} from "../controllers/auth.controller.js";

import validateRequest from "../middleware/validateRequest.js";

import { registerSchema, loginSchema } from "../validations/auth.validation.js";

import { authenticateUser } from "../middleware/auth.middleware.js";
import {
    authLimiter,
    loginAccountLimiter,
    refreshLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.get("/me", authenticateUser, getCurrentUser);

router.post("/register", authLimiter, validateRequest(registerSchema), registerUser);

router.post(
    "/login",
    authLimiter,
    validateRequest(loginSchema),
    loginAccountLimiter,
    loginUser,
);

router.post("/refresh", refreshLimiter, refreshAccessToken);

router.post("/logout", logoutUser);

export default router;
