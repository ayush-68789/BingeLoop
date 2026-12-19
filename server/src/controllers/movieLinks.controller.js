import mongoose from "mongoose";
import Movie from "../models/movie.model.js";

export async function getMovieLinks(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: "Invalid movie ID" });
    }
    const movie = await Movie.findById(req.params.id).select("title streamingLinks downloadLinks");
    if (!movie) return res.status(404).json({ success: false, message: "Movie not found" });
    return res.json({ success: true, data: movie });
}

export function manageLinks(field, operation) {
    return async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid movie ID" });
            }
            if (operation !== "add" && !mongoose.isValidObjectId(req.params.linkId)) {
                return res.status(400).json({ success: false, message: "Invalid link ID" });
            }
            const movie = await Movie.findById(req.params.id);
            if (!movie) return res.status(404).json({ success: false, message: "Movie not found" });
            const links = movie[field];
            if (operation === "add") {
                links.push(req.body);
            } else {
                const link = links.id(req.params.linkId);
                if (!link) return res.status(404).json({ success: false, message: "Link not found" });
                if (operation === "delete") {
                    link.deleteOne();
                } else {
                    if (req.body.provider !== undefined) link.provider = req.body.provider;
                    if (req.body.url !== undefined) link.url = req.body.url;
                    if (req.body.quality !== undefined) link.quality = req.body.quality;
                    if (req.body.isActive !== undefined) link.isActive = req.body.isActive;
                }
            }
            if (req.body?.quality && operation !== "delete" && !movie.quality.includes(req.body.quality)) {
                movie.quality.push(req.body.quality);
            }
            await movie.save();
            return res.status(operation === "add" ? 201 : 200).json({ success: true, data: movie[field] });
        } catch (error) {
            return res.status(500).json({ success: false, message: "Unable to update links" });
        }
    };
}
