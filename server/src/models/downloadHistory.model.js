import mongoose from "mongoose";

const downloadHistorySchema = new mongoose.Schema(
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

        downloadedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true },
);

const DownloadHistory = mongoose.model(
    "DownloadHistory",
    downloadHistorySchema,
);

export default DownloadHistory;