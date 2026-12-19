import express from "express";
import { authenticateAdmin } from "../middleware/auth.middleware.js";
import { getDashboard } from "../controllers/dashboard.controller.js";

const router = express.Router();
router.get("/", authenticateAdmin, getDashboard);
export default router;
