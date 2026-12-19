import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { getAccessSecret } from "../config/env.js";

const authenticateByType = (expectedType) => async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message:
                    expectedType === "admin"
                        ? "Admin authentication required"
                        : "Authentication required",
            });
        }

        const accessToken = authHeader.split(" ")[1];
        if (!accessToken) {
            return res.status(401).json({
                success: false,
                message:
                    expectedType === "admin"
                        ? "Admin authentication required"
                        : "Authentication required",
            });
        }

        const secret = getAccessSecret(expectedType);
        const decoded = jwt.verify(accessToken, secret, {
            algorithms: ["HS256"],
        });

        if (decoded.tokenType !== expectedType) {
            return res.status(403).json({
                success: false,
                message:
                    expectedType === "admin"
                        ? "Admin access required"
                        : "User access required",
            });
        }

        const user = await User.findById(decoded.id);

        if (
            !user ||
            !user.isActive ||
            user.role !== expectedType ||
            (user.tokenVersion ?? 0) !== (decoded.tokenVersion ?? 0)
        ) {
            return res.status(expectedType === "admin" ? 403 : 401).json({
                success: false,
                message:
                    expectedType === "admin"
                        ? "Admin account unavailable or unauthorized"
                        : "User account unavailable",
            });
        }

        req.user = user;
        next();
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message:
                    expectedType === "admin"
                        ? "Invalid or expired admin access token"
                        : "Invalid or expired access token",
            });
        }

        console.error(
            `${expectedType === "admin" ? "Admin" : "User"} authentication error:`,
            error.message,
        );

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// VERIFY USER AUTHENTICATION
export const authenticateUser = authenticateByType("user");

// VERIFY ADMIN AUTHENTICATION
export const authenticateAdmin = authenticateByType("admin");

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
