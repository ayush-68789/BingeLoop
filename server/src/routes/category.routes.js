import express from "express";
import {createCategory,getCategories,updateCategory,deleteCategory} from "../controllers/category.controller.js";
import {createCategorySchema,updateCategorySchema} from "../validations/category.validation.js";
import validateRequest from "../middleware/validateRequest.js";

const router = express.Router();

// Create a category
router.post("/", validateRequest(createCategorySchema), createCategory);

// Get all active categories
router.get("/", getCategories);

// Update a category
router.patch("/:id", validateRequest(updateCategorySchema), updateCategory);

// Delete a category
router.delete("/:id", deleteCategory);

export default router;