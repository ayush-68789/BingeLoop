import mongoose from "mongoose";
import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import { purgeAccountData } from "../services/accountRetention.service.js";

export async function purgeScheduledUser(req, res) {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid user ID" });
        }
        const user = await User.findOne({ _id: id, role: "user", deletedAt: { $ne: null } });
        if (!user) return res.status(404).json({ success: false, message: "Scheduled account not found" });
        await purgeAccountData(user._id);
        return res.status(200).json({ success: true, message: "Account permanently deleted" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to delete account" });
    }
}

// GET ALL USERS
export const getAllUsers = async (req, res) => {
    try {
        const query = res.locals?.validatedQuery || req.query;
        const page = Number(query.page) || 1;
        const limit = Number(query.limit) || 12;

        const skip = (page - 1) * limit;

        const filter = { role: "user", deletedAt: query.scheduled ? { $ne: null } : null };

        if (query.isActive !== undefined) {
            filter.isActive = query.isActive;
        }

        const totalUsers = await User.countDocuments(filter);

        const users = await User.find(filter)
            .select("name email role isActive createdAt deletedAt purgeAt")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            data: {
                users,
                pagination: {
                    totalUsers,
                    currentPage: page,
                    totalPages: Math.ceil(totalUsers / limit),
                    limit,
                },
            },
        });
    } catch (error) {
        console.error("Get all users error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET SINGLE USER
export const getSingleUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        const user = await User.findById(id).select(
            "name email role isActive createdAt updatedAt",
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        console.error("Get single user error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// ACTIVATE OR DEACTIVATE USER
export const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        if (id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot change your own account status",
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        if (user.deletedAt && isActive) {
            return res.status(400).json({ success: false, message: "This account is scheduled for deletion" });
        }

        if (user.role === "admin" && isActive === false) {
            const otherActiveAdmins = await User.countDocuments({
                role: "admin",
                isActive: true,
                _id: { $ne: user._id },
            });
            if (otherActiveAdmins === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot deactivate the last active administrator",
                });
            }
        }

        user.isActive = isActive;
        if (!isActive) {
            user.tokenVersion = (user.tokenVersion ?? 0) + 1;
        }

        await user.save();

        if (!isActive) {
            await Session.deleteMany({ user: user._id });
        }

        return res.status(200).json({
            success: true,
            message: isActive
                ? "User activated successfully"
                : "User deactivated successfully",
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                isActive: user.isActive,
            },
        });
    } catch (error) {
        console.error("Update user status error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// DELETE USER (SOFT DELETE)
export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        if (id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own account",
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        if (user.role === "admin") {
            const otherActiveAdmins = await User.countDocuments({
                role: "admin",
                isActive: true,
                _id: { $ne: user._id },
            });
            if (otherActiveAdmins === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot delete the last active administrator",
                });
            }
        }

        if (user.deletedAt) {
            return res.status(200).json({ success: true, message: "Account is already scheduled for deletion", data: { purgeAt: user.purgeAt } });
        }
        user.isActive = false;
        user.deletedAt = new Date();
        user.purgeAt = new Date(user.deletedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
        user.tokenVersion = (user.tokenVersion ?? 0) + 1;

        await user.save();
        await Session.deleteMany({ user: user._id });

        return res.status(200).json({
            success: true,
            message: "Account scheduled for permanent deletion in 7 days",
            data: { purgeAt: user.purgeAt },
        });
    } catch (error) {
        console.error("Delete user error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
