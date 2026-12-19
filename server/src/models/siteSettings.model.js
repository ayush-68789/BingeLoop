import mongoose from "mongoose";

const schema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    homeVideoUrl: { type: String, default: "" },
    featuredCatalog: {
        title: String,
        isActive: Boolean,
        position: Number,
        limit: Number,
        selectionMode: String,
        categories: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
        movies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
        movieOrder: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
        excludedMovies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
        hiddenCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    },
    pageCopy: {
        homeIntro: String,
        browseHeading: String,
        loginHeading: String,
        registerHeading: String,
        profileLabel: String,
        introHeading: String,
        catalogHeading: String,
        closingHeading: String,
    },
    design: {
        palette: String,
        typography: String,
        corners: String,
        heroLayout: String,
        sectionOrder: String,
        petals: Boolean,
        showIntroduction: Boolean,
        showCatalog: Boolean,
        showClosing: Boolean,
    },
}, { timestamps: true });

export default mongoose.model("SiteSettings", schema);
