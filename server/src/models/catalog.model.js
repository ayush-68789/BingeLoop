import mongoose from "mongoose";

const catalogSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 100 },
    mode: { type: String, enum: ["manual", "category", "mixed"], required: true },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    movies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
    movieOrder: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
    excludedMovies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
    hiddenCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    position: { type: Number, default: 1, min: 0 },
    limit: { type: Number, default: 12, min: 1, max: 50 },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model("Catalog", catalogSchema);
