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

        // Verify the access token
        const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);

        // Find the user associated with the token
        const user = await User.findById(decoded.id);

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "User not found or account inactive",
            });
        }

        // Make user information available to controllers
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

        console.error("Authentication error:", error);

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
