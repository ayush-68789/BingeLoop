import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        refreshTokenHash: {
            type: String,
            required: true,
            select: false,
        },

        usedRefreshTokenHashes: {
            type: [String],
            default: [],
            select: false,
        },

        tokenType: {
            type: String,
            enum: ["user", "admin"],
            default: "user",
            required: true,
        },

        expiresAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ user: 1, tokenType: 1 });
sessionSchema.index({ usedRefreshTokenHashes: 1 });

const Session = mongoose.model("Session", sessionSchema);

export default Session;
