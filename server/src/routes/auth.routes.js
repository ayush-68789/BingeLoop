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

const router = express.Router();

router.get("/me", authenticateUser, getCurrentUser);

router.post("/register", validateRequest(registerSchema), registerUser);

router.post("/login", validateRequest(loginSchema), loginUser);

router.post("/refresh", refreshAccessToken);

router.post("/logout", logoutUser);

export default router;
