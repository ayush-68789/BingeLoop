import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

// VERIFY USER AUTHENTICATION
export const authenticateUser = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const accessToken = authHeader.split(" ")[1];

        const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);

        if (decoded.tokenType !== "user") {
            return res.status(403).json({
                success: false,
                message: "User access required",
            });
        }

        const user = await User.findById(decoded.id);

        if (!user || !user.isActive || user.role !== "user") {
            return res.status(401).json({
                success: false,
                message: "User account unavailable",
            });
        }

        req.user = user;

        next();
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired access token",
            });
        }

        console.error("User authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// VERIFY ADMIN AUTHENTICATION
export const authenticateAdmin = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Admin authentication required",
            });
        }

        const accessToken = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            accessToken,
            process.env.JWT_ADMIN_ACCESS_SECRET,
        );

        if (decoded.tokenType !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required",
            });
        }

        const user = await User.findById(decoded.id);

        if (!user || !user.isActive || user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin account unavailable or unauthorized",
            });
        }

        req.user = user;

        next();
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired admin access token",
            });
        }

        console.error("Admin authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// VERIFY ADMIN AUTHORIZATION
export const authorizeAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required",
        });
    }

    next();
};
