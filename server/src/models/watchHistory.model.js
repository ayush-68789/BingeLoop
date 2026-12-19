import mongoose from "mongoose";

const watchHistorySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        movie: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Movie",
            required: true,
        },

        progress: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        lastWatchedAt: {
            type: Date,
            default: Date.now,
        },

        completed: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true },
);

// One history entry per user per movie
watchHistorySchema.index({ user: 1, movie: 1 }, { unique: true });

const WatchHistory = mongoose.model("WatchHistory", watchHistorySchema);

export default WatchHistory;