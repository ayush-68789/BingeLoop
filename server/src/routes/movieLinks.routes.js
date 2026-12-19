import express from "express";
import { authenticateAdmin, authorizeAdmin } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";
import { createLinkSchema, updateLinkSchema } from "../validations/movieLinks.validation.js";
import { manageLinks, getMovieLinks } from "../controllers/movieLinks.controller.js";

const router = express.Router();
router.get("/:id/link-sources", authenticateAdmin, authorizeAdmin, getMovieLinks);
for (const [path, field] of [["streaming-links", "streamingLinks"], ["download-links", "downloadLinks"]]) {
    const base = `/:id/${path}`;
    router.post(base, authenticateAdmin, authorizeAdmin, validateRequest(createLinkSchema), manageLinks(field, "add"));
    router.patch(`${base}/:linkId`, authenticateAdmin, authorizeAdmin, validateRequest(updateLinkSchema), manageLinks(field, "update"));
    router.delete(`${base}/:linkId`, authenticateAdmin, authorizeAdmin, manageLinks(field, "delete"));
}
export default router;
