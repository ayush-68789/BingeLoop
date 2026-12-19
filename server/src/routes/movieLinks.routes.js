import express from "express";
import { authenticateUser, authorizeAdmin } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";
import { createLinkSchema, updateLinkSchema } from "../validations/movieLinks.validation.js";
import { manageLinks } from "../controllers/movieLinks.controller.js";

const router = express.Router();
for (const [path, field] of [["streaming-links", "streamingLinks"], ["download-links", "downloadLinks"]]) {
    const base = `/:id/${path}`;
    router.post(base, authenticateUser, authorizeAdmin, validateRequest(createLinkSchema), manageLinks(field, "add"));
    router.patch(`${base}/:linkId`, authenticateUser, authorizeAdmin, validateRequest(updateLinkSchema), manageLinks(field, "update"));
    router.delete(`${base}/:linkId`, authenticateUser, authorizeAdmin, manageLinks(field, "delete"));
}
export default router;
