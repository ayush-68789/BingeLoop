import express from "express";

import {
    loginAdmin,
    logoutAdmin,
    refreshAdminAccessToken,
    getCurrentAdmin,
} from "../controllers/auth.controller.js";

import validateRequest from "../middleware/validateRequest.js";

import { loginSchema } from "../validations/auth.validation.js";

import { authenticateAdmin } from "../middleware/auth.middleware.js";
import {
    authLimiter,
    loginAccountLimiter,
    refreshLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.get("/me", authenticateAdmin, getCurrentAdmin);

router.post(
    "/login",
    authLimiter,
    validateRequest(loginSchema),
    loginAccountLimiter,
    loginAdmin,
);

router.post("/refresh", refreshLimiter, refreshAdminAccessToken);

router.post("/logout", logoutAdmin);

export default router;
