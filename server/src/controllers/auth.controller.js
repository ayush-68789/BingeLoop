import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import Session from "../models/session.model.js";

const generateAccessToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            role: user.role,
        },
        process.env.JWT_ACCESS_SECRET,
        {
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
        },
    );
};

// REGISTER USER
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check whether the email is already registered
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered",
            });
        }

        // Hash the password before saving it
        const saltRounds = Number(process.env.SALT);
        const salt = await bcrypt.genSalt(saltRounds);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create the user account
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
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
        // Handle duplicate email index errors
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
// LOGIN USER
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find the user and include their password hash
        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Check whether the account is active
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive",
            });
        }

        // Compare the entered password with the stored hash
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Generate an access token
        const accessToken = generateAccessToken(user);

        // Generate a random refresh token
        const refreshToken = crypto.randomBytes(64).toString("hex");

        // Hash the refresh token before storing it
        const refreshTokenHash = crypto
            .createHash("sha256")
            .update(refreshToken)
            .digest("hex");

        // Calculate the session expiry date
        const expiresAt = new Date(
            Date.now() +
            Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS) *
            24 * 60 * 60 * 1000
        );

        // Create a new login session
        await Session.create({
            user: user._id,
            refreshTokenHash,
            expiresAt,
        });

        // Send refresh token in a secure cookie
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            expires: expiresAt,
            path : "/" 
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

// REFRESH ACCESS TOKEN
export const refreshAccessToken = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is missing",
            });
        }

        // Hash the received refresh token
        const refreshTokenHash = crypto
            .createHash("sha256")
            .update(refreshToken)
            .digest("hex");

        // Find the matching session
        const session = await Session.findOne({
            refreshTokenHash,
            expiresAt: { $gt: new Date() },
        }).select("+refreshTokenHash");

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token",
            });
        }

        // Find the user connected to this session
        const user = await User.findById(session.user);

        if (!user || !user.isActive) {
            await Session.findByIdAndDelete(session._id);

            return res.status(401).json({
                success: false,
                message: "User account is unavailable",
            });
        }

        // Generate a new refresh token
        const newRefreshToken = crypto.randomBytes(64).toString("hex");

        const newRefreshTokenHash = crypto
            .createHash("sha256")
            .update(newRefreshToken)
            .digest("hex");

        // Set the new session expiry
        const expiresAt = new Date(
            Date.now() +
            Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS) *
            24 * 60 * 60 * 1000
        );

        // Replace the old refresh token hash
        const updatedSession = await Session.findOneAndUpdate(
            {
                _id: session._id,
                refreshTokenHash,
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

        // Set the rotated refresh token cookie
        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            expires: expiresAt,
            path : "/"
        });

        // Generate a new access token
        const accessToken = generateAccessToken(user);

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

// LOGOUT USER
export const logoutUser = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (refreshToken) {
            // Hash the refresh token
            const refreshTokenHash = crypto
                .createHash("sha256")
                .update(refreshToken)
                .digest("hex");

            // Delete only the session matching this token
            await Session.findOneAndDelete({
                refreshTokenHash,
            });
        }

        // Clear the refresh token cookie
        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path : "/"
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