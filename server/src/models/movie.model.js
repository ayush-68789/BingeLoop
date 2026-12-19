import mongoose from "mongoose";

const movieSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
        },

        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 3000,
        },

        poster: {
            type: String,
            required: true,
            trim: true,
        },

        backdrop: {
            type: String,
            default: "",
            trim: true,
        },

        releaseYear: {
            type: Number,
            required: true,
            min: 1888,
        },

        duration: {
            type: Number,
            required: true,
            min: 1,
        },

        language: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50,
        },

        categories: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Category",
                required: true,
            },
        ],

        cast: [
            {
                type: String,
                trim: true,
            },
        ],

        director: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },

        quality: [
            {
                type: String,
                enum: ["480p", "720p", "1080p", "2160p"],
            },
        ],

        streamingLinks: [
            {
                provider: {
                    type: String,
                    required: true,
                    trim: true,
                },
                url: {
                    type: String,
                    required: true,
                    trim: true,
                },
                quality: { type: String, enum: ["480p", "720p", "1080p", "2160p"] },
                isActive: {
                    type: Boolean,
                    default: true,
                },
            },
        ],

        downloadLinks: [
            {
                provider: {
                    type: String,
                    required: true,
                    trim: true,
                },
                url: {
                    type: String,
                    required: true,
                    trim: true,
                },
                quality: { type: String, enum: ["480p", "720p", "1080p", "2160p"] },
                isActive: {
                    type: Boolean,
                    default: true,
                },
            },
        ],

        isActive: {
            type: Boolean,
            default: true,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    },
);

movieSchema.index(
    { title: "text", description: "text" },
    { default_language: "none", language_override: "_textIndexLanguage" },
);
movieSchema.index({ releaseYear: -1 });
movieSchema.index({ categories: 1 });

const Movie = mongoose.model("Movie", movieSchema);

export default Movie;
