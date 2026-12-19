import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import Session from "../models/session.model.js";
import {
    getAccessSecret,
    getAccessExpiresIn,
    getRefreshExpiresDays,
    getSaltRounds,
    getCookieOptions,
} from "../config/env.js";

// Dummy bcrypt hash used to equalize timing when a user email is not found
const DUMMY_PASSWORD_HASH =
    "$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V5m4h7l2U6f1Q9eQ9s9e9e9e9e9e9e";

const getRefreshCookieConfig = (tokenType) =>
    tokenType === "admin"
        ? { cookieName: "adminRefreshToken", cookiePath: "/api/admin/auth" }
        : { cookieName: "refreshToken", cookiePath: "/api/auth" };

// GENERATE ACCESS TOKEN
const generateAccessToken = (user, tokenType) => {
    const secret = getAccessSecret(tokenType);

    return jwt.sign(
        {
            id: user._id,
            tokenType,
            tokenVersion: user.tokenVersion ?? 0,
        },
        secret,
        {
            algorithm: "HS256",
            expiresIn: getAccessExpiresIn(),
        },
    );
};

// GENERATE REFRESH TOKEN HASH
const generateRefreshTokenHash = (refreshToken) => {
    return crypto.createHash("sha256").update(refreshToken).digest("hex");
};

// LOGIN USER OR ADMIN
const loginAccount = async (req, res, tokenType) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select("+password");

        const passwordHash = user ? user.password : DUMMY_PASSWORD_HASH;
        const isPasswordCorrect = await bcrypt.compare(password, passwordHash);

        if (!user || !isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive",
            });
        }

        if (user.role !== tokenType) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to use this login",
            });
        }

        if (
            tokenType === "admin" &&
            process.env.ADMIN_EMAIL &&
            user.email !== process.env.ADMIN_EMAIL.trim().toLowerCase()
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to use this login",
            });
        }

        const accessToken = generateAccessToken(user, tokenType);
        const refreshToken = crypto.randomBytes(64).toString("hex");
        const refreshTokenHash = generateRefreshTokenHash(refreshToken);

        const expiresAt = new Date(
            Date.now() + getRefreshExpiresDays() * 24 * 60 * 60 * 1000,
        );

        await Session.create({
            user: user._id,
            refreshTokenHash,
            usedRefreshTokenHashes: [],
            tokenType,
            expiresAt,
        });

        const { cookieName, cookiePath } = getRefreshCookieConfig(tokenType);

        res.cookie(
            cookieName,
            refreshToken,
            getCookieOptions(cookiePath, expiresAt),
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                accessToken,
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                },
            },
        });
    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// REGISTER USER
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered",
            });
        }

        const saltRounds = getSaltRounds();
        const salt = await bcrypt.genSalt(saltRounds);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "user",
        });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered",
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// USER LOGIN
export const loginUser = async (req, res) => {
    return loginAccount(req, res, "user");
};

// ADMIN LOGIN
export const loginAdmin = async (req, res) => {
    return loginAccount(req, res, "admin");
};

// REFRESH USER OR ADMIN ACCESS TOKEN
const refreshAccountToken = async (req, res, tokenType) => {
    try {
        const { cookieName, cookiePath } = getRefreshCookieConfig(tokenType);
        const refreshToken = req.cookies?.[cookieName];

        if (!refreshToken || typeof refreshToken !== "string") {
            return res.status(401).json({
                success: false,
                message: "Refresh token is missing",
            });
        }

        const refreshTokenHash = generateRefreshTokenHash(refreshToken);

        const session = await Session.findOne({
            refreshTokenHash,
            tokenType,
            expiresAt: { $gt: new Date() },
        }).select("+refreshTokenHash");

        if (!session) {
            // Detect reuse of a previously rotated refresh token
            const reusedSession = await Session.findOne({
                usedRefreshTokenHashes: refreshTokenHash,
                tokenType,
            });

            if (reusedSession) {
                await Session.deleteMany({
                    user: reusedSession.user,
                    tokenType,
                });
                res.clearCookie(cookieName, getCookieOptions(cookiePath));
                return res.status(401).json({
                    success: false,
                    message: "Refresh token reuse detected. Please log in again.",
                });
            }

            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token",
            });
        }

        const user = await User.findById(session.user);

        if (!user || !user.isActive || user.role !== tokenType) {
            await Session.findByIdAndDelete(session._id);
            res.clearCookie(cookieName, getCookieOptions(cookiePath));

            return res.status(401).json({
                success: false,
                message: "Account is unavailable or unauthorized",
            });
        }

        const newRefreshToken = crypto.randomBytes(64).toString("hex");
        const newRefreshTokenHash = generateRefreshTokenHash(newRefreshToken);

        const expiresAt = new Date(
            Date.now() + getRefreshExpiresDays() * 24 * 60 * 60 * 1000,
        );

        const updatedSession = await Session.findOneAndUpdate(
            {
                _id: session._id,
                refreshTokenHash,
                tokenType,
                expiresAt: { $gt: new Date() },
            },
            {
                $set: {
                    refreshTokenHash: newRefreshTokenHash,
                    expiresAt,
                },
                $push: {
                    usedRefreshTokenHashes: {
                        $each: [refreshTokenHash],
                        $slice: -20,
                    },
                },
            },
            {
                new: true,
            },
        );

        if (!updatedSession) {
            await Session.deleteMany({ user: session.user, tokenType });
            res.clearCookie(cookieName, getCookieOptions(cookiePath));
            return res.status(401).json({
                success: false,
                message: "Refresh token is invalid or already used",
            });
        }

        res.cookie(
            cookieName,
            newRefreshToken,
            getCookieOptions(cookiePath, expiresAt),
        );

        const accessToken = generateAccessToken(user, tokenType);

        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully",
            data: {
                accessToken,
            },
        });
    } catch (error) {
        console.error("Token refresh error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// USER TOKEN REFRESH
export const refreshAccessToken = async (req, res) => {
    return refreshAccountToken(req, res, "user");
};

// ADMIN TOKEN REFRESH
export const refreshAdminAccessToken = async (req, res) => {
    return refreshAccountToken(req, res, "admin");
};

// USER OR ADMIN LOGOUT
const logoutAccount = async (req, res, tokenType) => {
    try {
        const { cookieName, cookiePath } = getRefreshCookieConfig(tokenType);
        const refreshToken = req.cookies?.[cookieName];

        if (refreshToken && typeof refreshToken === "string") {
            const refreshTokenHash = generateRefreshTokenHash(refreshToken);

            await Session.findOneAndDelete({
                refreshTokenHash,
                tokenType,
            });
        }

        res.clearCookie(cookieName, getCookieOptions(cookiePath));

        return res.status(200).json({
            success: true,
            message: "Logged out successfully",
        });
    } catch (error) {
        console.error("Logout error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// USER LOGOUT
export const logoutUser = async (req, res) => {
    return logoutAccount(req, res, "user");
};

// ADMIN LOGOUT
export const logoutAdmin = async (req, res) => {
    return logoutAccount(req, res, "admin");
};

// GET CURRENT USER
export const getCurrentUser = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            data: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
            },
        });
    } catch (error) {
        console.error("Get current user error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

// GET CURRENT ADMIN
export const getCurrentAdmin = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            data: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
            },
        });
    } catch (error) {
        console.error("Get current admin error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
