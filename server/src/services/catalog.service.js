import Catalog from "../models/catalog.model.js";
import Movie from "../models/movie.model.js";
import SiteSettings from "../models/siteSettings.model.js";

const movieFields = "title poster backdrop releaseYear duration language categories quality";
const categoryId = (category) => String(category?._id || category);

export function featuredCatalog(settings = {}) {
    const featured = settings.featuredCatalog || {};
    return {
        _id: "featured", mode: "featured",
        title: featured.title || settings.pageCopy?.catalogHeading || "Featured Movies & Series",
        usesDefaultTitle: !featured.title,
        isActive: featured.isActive ?? true,
        position: featured.position ?? 0,
        limit: featured.limit ?? 12,
        selectionMode: featured.selectionMode || "recent",
        categories: featured.categories || [], movies: featured.movies || [],
        movieOrder: featured.movieOrder || [], excludedMovies: featured.excludedMovies || [],
        hiddenCategories: featured.hiddenCategories || [],
    };
}

export async function resolveCatalog(catalog, categoryFilter) {
    const limit = catalog.limit || 12;
    const mode = catalog.mode === "featured" ? (catalog.selectionMode || "recent") : catalog.mode;
    const excluded = (catalog.excludedMovies || []).map(String);
    const manualIds = (mode === "manual" || mode === "mixed") ? (catalog.movies || []).map(String) : [];
    const categoryIds = (mode === "category" || mode === "mixed") ? (catalog.categories || []).map(String) : [];
    const priority = (catalog.movieOrder || []).map(String).filter((id) => !excluded.includes(id));
    const excludedCategories = (catalog.hiddenCategories || []).map(String);
    const manual = manualIds.length
        ? await Movie.find({ _id: { $in: manualIds }, isActive: true }).select(movieFields).populate("categories", "name").lean() : [];
    const byId = new Map(manual.map((movie) => [String(movie._id), movie]));
    let ordered = manualIds.filter((id) => !excluded.includes(id)).map((id) => byId.get(id)).filter(Boolean)
        .filter((movie) => !(movie.categories || []).some((id) => excludedCategories.includes(categoryId(id))))
        .filter((movie) => !categoryFilter || (movie.categories || []).some((id) => categoryId(id) === categoryFilter));
    if (mode === "recent" || categoryIds.length) {
        const filter = { isActive: true, _id: { $nin: [...manualIds, ...excluded] } };
        if (excludedCategories.length) filter.$and = [{ categories: { $nin: excludedCategories } }];
        if (categoryIds.length) filter.categories = { $in: categoryIds };
        if (categoryFilter) {
            if (filter.categories) { filter.$and = [...(filter.$and || []), { categories: categoryFilter }]; }
            else filter.categories = categoryFilter;
        }
        const preferredIds = priority.filter((id) => !manualIds.includes(id));
        if (preferredIds.length) {
            const preferred = await Movie.find({ ...filter, $and: [...(filter.$and || []), { _id: { $in: preferredIds } }] })
                .select(movieFields).populate("categories", "name").lean();
            const preferredMap = new Map(preferred.map((movie) => [String(movie._id), movie]));
            ordered.push(...preferredIds.map((id) => preferredMap.get(id)).filter(Boolean));
        }
        const remaining = await Movie.find({ ...filter, _id: { $nin: [...manualIds, ...excluded, ...preferredIds] } })
            .select(movieFields).populate("categories", "name").sort({ createdAt: -1, _id: -1 }).limit(limit).lean();
        ordered.push(...remaining);
    }
    const ranks = new Map(priority.map((id, index) => [id, index]));
    ordered.sort((a, b) => (ranks.get(String(a._id)) ?? Infinity) - (ranks.get(String(b._id)) ?? Infinity));
    return { ...catalog, movies: ordered.slice(0, limit) };
}

export async function listCatalogs(publicView = false) {
    const query = Catalog.find(publicView ? { isActive: true } : {}).sort({ position: 1, createdAt: 1 });
    if (!publicView) query.populate("movies excludedMovies", "title");
    const [settings, catalogs] = await Promise.all([
        SiteSettings.findOne({ key: "home" }).lean(),
        query.lean(),
    ]);
    const featured = featuredCatalog(settings || {});
    if (!publicView) {
        const ids = [...new Set([...featured.movies, ...featured.excludedMovies].map(String))];
        if (ids.length) {
            const movies = await Movie.find({ _id: { $in: ids } }).select("_id title").lean();
            const byId = new Map(movies.map((movie) => [String(movie._id), movie]));
            featured.movies = featured.movies.map((id) => byId.get(String(id))).filter(Boolean);
            featured.excludedMovies = featured.excludedMovies.map((id) => byId.get(String(id))).filter(Boolean);
        }
    }
    const sections = [featured, ...catalogs]
        .filter((catalog) => !publicView || catalog.isActive)
        .sort((a, b) => a.position - b.position);
    return publicView
        ? Promise.all(sections.map(async (catalog) => {
            try { return await resolveCatalog(catalog); }
            catch (error) {
                console.error("Catalog movie loading failed:", String(catalog._id), error.message);
                return { ...catalog, loadError: true, movies: [] };
            }
        }))
        : sections;
}
