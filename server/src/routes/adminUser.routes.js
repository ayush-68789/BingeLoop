import express from "express";

import {
    getAllUsers,
    getSingleUser,
    updateUserStatus,
    deleteUser,
    purgeScheduledUser,
} from "../controllers/adminUser.controller.js";

import { authenticateAdmin } from "../middleware/auth.middleware.js";

import validateRequest from "../middleware/validateRequest.js";
import validateQuery from "../validations/validateQuery.js";

import {
    getUsersQuerySchema,
    updateUserStatusSchema,
} from "../validations/adminUser.validation.js";

const router = express.Router();

// GET ALL USERS
router.get(
    "/",
    authenticateAdmin,
    validateQuery(getUsersQuerySchema),
    getAllUsers,
);

// GET SINGLE USER
router.get("/:id", authenticateAdmin, getSingleUser);

// ACTIVATE OR DEACTIVATE USER
router.patch(
    "/:id/status",
    authenticateAdmin,
    validateRequest(updateUserStatusSchema),
    updateUserStatus,
);

// DELETE USER (SOFT DELETE)
router.delete("/:id", authenticateAdmin, deleteUser);
router.delete("/:id/purge", authenticateAdmin, purgeScheduledUser);

export default router;
