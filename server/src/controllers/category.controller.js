import mongoose from "mongoose";
import Category from "../models/category.model.js";
import Movie from "../models/movie.model.js";
import Catalog from "../models/catalog.model.js";
import SiteSettings from "../models/siteSettings.model.js";

export const createCategory = async (req, res) => {
    try {
        // SECURITY: Explicit destructuring prevents mass assignment attacks
        // (stops attackers from injecting unexpected fields like isActive or _id)
        const { name, description } = req.body;

        const category = await Category.create({
            name,
            description,
        });

        return res.status(201).json({
            success: true,
            message: "Category created successfully",
            data: category,
        });
    } catch (error) {
        // SECURITY: Prevents exposing raw Mongoose schema internals while still giving usable feedback
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: Object.values(error.errors).map((err) => err.message),
            });
        }

        // SECURITY: Handles duplicate unique index errors cleanly without leaking raw database query/index details
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A category with this name already exists",
            });
        }

        console.error("Create category error:", error);

        // SECURITY: Generic error message prevents information disclosure (hides stack traces and DB structure)
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET ALL ACTIVE CATEGORIES
export const getCategories = async (req, res) => {
    try {
        // SECURITY: Filters to only isActive: true so deactivated/hidden categories are not exposed
        const categories = await Category.find({
            isActive: true,
        })
            // EXTRA PARAMETER: .sort({ name: 1 }) sorts results alphabetically by name (1 = ascending, -1 = descending)
            .sort({ name: 1 });

        return res.status(200).json({
            success: true,
            count: categories.length,
            data: categories,
        });
    } catch (error) {
        console.error("Get categories error:", error);

        // SECURITY: Generic error message prevents information disclosure
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// UPDATE CATEGORY
export const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;

        // SECURITY: Input validation on URL param prevents malformed IDs / CastErrors and avoids unnecessary DB queries
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID",
            });
        }

        // SECURITY: Explicit destructuring prevents mass assignment attacks
        const updateData = {};

        if (req.body.name !== undefined) {
            updateData.name = req.body.name;
        }

        if (req.body.description !== undefined) {
            updateData.description = req.body.description;
        }

        if (req.body.isActive !== undefined) {
            updateData.isActive = req.body.isActive;
        }

        const category = await Category.findByIdAndUpdate(
            id,
            { $set: updateData },
            {
                new: true,
                runValidators: true,
            },
        );

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            data: category,
        });
    } catch (error) {
        // SECURITY: Catches schema validation errors without leaking internal database details
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: Object.values(error.errors).map((err) => err.message),
            });
        }

        // SECURITY: Prevents leaking raw MongoDB duplicate key/index details
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A category with this name already exists",
            });
        }

        console.error("Update category error:", error);

        // SECURITY: Generic error message prevents information disclosure
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// DELETE CATEGORY (SOFT DELETE)
export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        // SECURITY: Validates ID format before querying the database to prevent CastErrors
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID",
            });
        }

        // SECURITY: Soft delete (sets isActive: false) prevents accidental permanent data loss
        // and preserves referential integrity/audit history
        const category = await Category.findOneAndUpdate(
            {
                _id: id,
                isActive: true,
            },
            {
                isActive: false,
            },
            {
                new: true,
            },
        );

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        await Promise.all([
            Movie.updateMany({ categories: id }, { $pull: { categories: id } }),
            Catalog.updateMany({}, { $pull: { categories: id, hiddenCategories: id } }),
            SiteSettings.updateOne({ key: "home" }, { $pull: {
                "featuredCatalog.categories": id, "featuredCatalog.hiddenCategories": id,
            } }),
        ]);
        return res.status(200).json({
            success: true,
            message: "Category deleted from active lists",
        });
    } catch (error) {
        console.error("Delete category error:", error);

        // SECURITY: Generic error message prevents information disclosure
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
