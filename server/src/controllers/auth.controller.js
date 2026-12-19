import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import Session from "../models/session.model.js";

// GENERATE ACCESS TOKEN
const generateAccessToken = (user, tokenType) => {
    let secret;

    if (tokenType === "admin") {
        secret = process.env.JWT_ADMIN_ACCESS_SECRET;
    } else {
        secret = process.env.JWT_ACCESS_SECRET;
    }

    return jwt.sign(
        {
            id: user._id,
            tokenType,
        },
        secret,
        {
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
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

        if (!user) {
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

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const accessToken = generateAccessToken(user, tokenType);

        const refreshToken = crypto.randomBytes(64).toString("hex");

        const refreshTokenHash = generateRefreshTokenHash(refreshToken);

        const expiresAt = new Date(
            Date.now() +
                Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS) *
                    24 *
                    60 *
                    60 *
                    1000,
        );

        await Session.create({
            user: user._id,
            refreshTokenHash,
            tokenType,
            expiresAt,
        });

        let cookieName;
        let cookiePath;

        if (tokenType === "admin") {
            cookieName = "adminRefreshToken";
            cookiePath = "/api/admin/auth";
        } else {
            cookieName = "refreshToken";
            cookiePath = "/api/auth";
        }

        res.cookie(cookieName, refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            expires: expiresAt,
            path: cookiePath,
        });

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
        console.error("Login error:", error);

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

        const saltRounds = Number(process.env.SALT);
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

        console.error("Registration error:", error);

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
        let cookieName;
        let cookiePath;

        if (tokenType === "admin") {
            cookieName = "adminRefreshToken";
            cookiePath = "/api/admin/auth";
        } else {
            cookieName = "refreshToken";
            cookiePath = "/api/auth";
        }

        const refreshToken = req.cookies[cookieName];

        if (!refreshToken) {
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
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token",
            });
        }

        const user = await User.findById(session.user);

        if (!user || !user.isActive || user.role !== tokenType) {
            await Session.findByIdAndDelete(session._id);

            return res.status(401).json({
                success: false,
                message: "Account is unavailable or unauthorized",
            });
        }

        const newRefreshToken = crypto.randomBytes(64).toString("hex");

        const newRefreshTokenHash = generateRefreshTokenHash(newRefreshToken);

        const expiresAt = new Date(
            Date.now() +
                Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS) *
                    24 *
                    60 *
                    60 *
                    1000,
        );

        const updatedSession = await Session.findOneAndUpdate(
            {
                _id: session._id,
                refreshTokenHash,
                tokenType,
                expiresAt: { $gt: new Date() },
            },
            {
                refreshTokenHash: newRefreshTokenHash,
                expiresAt,
            },
            {
                new: true,
            },
        );

        if (!updatedSession) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is invalid or already used",
            });
        }

        res.cookie(cookieName, newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            expires: expiresAt,
            path: cookiePath,
        });

        const accessToken = generateAccessToken(user, tokenType);

        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully",
            data: {
                accessToken,
            },
        });
    } catch (error) {
        console.error("Token refresh error:", error);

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
        let cookieName;
        let cookiePath;

        if (tokenType === "admin") {
            cookieName = "adminRefreshToken";
            cookiePath = "/api/admin/auth";
        } else {
            cookieName = "refreshToken";
            cookiePath = "/api/auth";
        }

        const refreshToken = req.cookies[cookieName];

        if (refreshToken) {
            const refreshTokenHash = generateRefreshTokenHash(refreshToken);

            await Session.findOneAndDelete({
                refreshTokenHash,
                tokenType,
            });
        }

        res.clearCookie(cookieName, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: cookiePath,
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully",
        });
    } catch (error) {
        console.error("Logout error:", error);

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
        console.error("Get current user error:", error);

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
        console.error("Get current admin error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};