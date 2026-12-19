import express from "express";
import validateRequest from "../middleware/validateRequest.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { analyticsLimiter } from "../middleware/rateLimit.middleware.js";
import { eventSchema } from "../validations/analytics.validation.js";
import { submitEvent, getTrending } from "../controllers/analytics.controller.js";

const analytics = express.Router();
analytics.post("/events", analyticsLimiter, validateRequest(eventSchema), submitEvent);
analytics.post("/events/authenticated", analyticsLimiter, authenticateUser, validateRequest(eventSchema), submitEvent);
export const trendingRoutes = express.Router();
trendingRoutes.get("/daily", getTrending(24));
trendingRoutes.get("/weekly", getTrending(168));
export default analytics;
