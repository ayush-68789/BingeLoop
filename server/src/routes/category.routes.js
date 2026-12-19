import express from "express";

import {createCategory,getCategories,updateCategory,deleteCategory} from "../controllers/category.controller.js";
import {createCategorySchema,updateCategorySchema} from "../validations/category.validation.js";
import { authenticateAdmin, authorizeAdmin } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";

const router = express.Router();

router.get("/", getCategories);

router.post("/", authenticateAdmin, authorizeAdmin, validateRequest(createCategorySchema), createCategory);

router.patch("/:id", authenticateAdmin, authorizeAdmin, validateRequest(updateCategorySchema), updateCategory);

router.delete("/:id", authenticateAdmin, authorizeAdmin, deleteCategory);

export default router;