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

const router = express.Router();

router.get("/me", authenticateAdmin, getCurrentAdmin);

router.post("/login", validateRequest(loginSchema), loginAdmin);

router.post("/refresh", refreshAdminAccessToken);

router.post("/logout", logoutAdmin);

export default router;
