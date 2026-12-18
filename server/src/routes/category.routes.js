import express from "express";

import {createCategory,getCategories,updateCategory,deleteCategory} from "../controllers/category.controller.js";
import {createCategorySchema,updateCategorySchema} from "../validations/category.validation.js";
import { authenticateUser , authorizeAdmin } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";

const router = express.Router();

router.get("/", getCategories);

router.post("/", authenticateUser, authorizeAdmin, validateRequest(createCategorySchema), createCategory);

router.patch("/:id",authenticateUser, authorizeAdmin, validateRequest(updateCategorySchema), updateCategory);

router.delete("/:id", authenticateUser, authorizeAdmin, deleteCategory);

export default router;