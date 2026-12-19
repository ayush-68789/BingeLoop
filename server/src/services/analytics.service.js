import AnalyticsEvent from "../models/analyticsEvent.model.js";
import Movie from "../models/movie.model.js";

export async function recordEvent(type, movie, user, visitor) {
    if (movie && !(await Movie.exists({ _id: movie, isActive: true }))) {
        return { missing: true };
    }
    const actor = user ? `user:${user}` : `visitor:${visitor}`;
    const bucket = Math.floor(Date.now() / 60000);
    try {
        await AnalyticsEvent.create({ type, movie, user, visitor: user ? undefined : visitor, actor, bucket });
        return { recorded: true };
    } catch (error) {
        if (error.code === 11000) return { recorded: false };
        throw error;
    }
}

const cache = new Map();
export async function trending(hours) {
    const cached = cache.get(hours);
    if (cached && cached.expires > Date.now()) return cached.data;
    const since = new Date(Date.now() - hours * 3600000);
    const data = await AnalyticsEvent.aggregate([
        { $match: { createdAt: { $gte: since }, movie: { $ne: null } } },
        { $group: { _id: { movie: "$movie", actor: "$actor", type: "$type" } } },
        { $group: { _id: "$_id.movie", score: { $sum: { $switch: {
            branches: [
                { case: { $eq: ["$_id.type", "watch"] }, then: 3 },
                { case: { $eq: ["$_id.type", "download"] }, then: 2 },
            ], default: 1,
        } } } } },
        { $lookup: { from: Movie.collection.name, localField: "_id", foreignField: "_id", as: "movie" } },
        { $unwind: "$movie" },
        { $match: { "movie.isActive": true } },
        { $sort: { score: -1, _id: 1 } },
        { $limit: 10 },
        { $project: { _id: 1, score: 1, title: "$movie.title", slug: "$movie.slug", poster: "$movie.poster" } },
    ]);
    cache.set(hours, { data, expires: Date.now() + 60000 });
    return data;
}
