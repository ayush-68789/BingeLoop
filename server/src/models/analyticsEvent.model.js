import mongoose from "mongoose";

const schema = new mongoose.Schema({
    type: { type: String, enum: ["search", "view", "watch", "download"], required: true },
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    visitor: String,
    bucket: { type: Number, required: true },
    actor: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

schema.index({ type: 1, movie: 1, actor: 1, bucket: 1 }, { unique: true });
schema.index({ createdAt: -1, movie: 1 });
export default mongoose.model("AnalyticsEvent", schema);