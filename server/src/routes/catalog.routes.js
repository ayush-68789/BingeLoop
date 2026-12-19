import express from "express";
import mongoose from "mongoose";
import Catalog from "../models/catalog.model.js";
import Category from "../models/category.model.js";
import Movie from "../models/movie.model.js";
import SiteSettings from "../models/siteSettings.model.js";
import { listCatalogs, featuredCatalog, resolveCatalog } from "../services/catalog.service.js";
import { authenticateAdmin, authorizeAdmin } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";
import { createCatalogSchema, updateCatalogSchema, featuredCatalogSchema, catalogOrderSchema, previewCatalogSchema } from "../validations/catalog.validation.js";

export const publicCatalogRoutes = express.Router();
export const adminCatalogRoutes = express.Router();
publicCatalogRoutes.get("/", async (_req, res) => {
    res.json({ success: true, data: await listCatalogs(true) });
});
publicCatalogRoutes.get("/featured", async (req, res) => {
    const category = req.query.category;
    if (category && (typeof category !== "string" || !mongoose.isValidObjectId(category))) {
        return res.status(400).json({ success: false, message: "Invalid category." });
    }
    const settings = await SiteSettings.findOne({ key: "home" }).lean();
    const catalog = featuredCatalog(settings || {});
    if (!catalog.isActive) return res.json({ success: true, data: { movies: [] } });
    res.json({ success: true, data: await resolveCatalog(catalog, category) });
});
adminCatalogRoutes.use(authenticateAdmin, authorizeAdmin);
adminCatalogRoutes.get("/", async (_req, res) => {
    res.json({ success: true, data: await listCatalogs() });
});

adminCatalogRoutes.patch("/order", validateRequest(catalogOrderSchema), async (req, res) => {
    const existing = await Catalog.find({}).select("_id").lean();
    const expected = new Set(["featured", ...existing.map((item) => String(item._id))]);
    if (req.body.ids.length !== expected.size || req.body.ids.some((id) => !expected.has(id))) {
        return res.status(409).json({ success: false, message: "Catalogs changed. Reload and try again." });
    }
    const featuredPosition = req.body.ids.indexOf("featured");
    await Promise.all([
        SiteSettings.findOneAndUpdate({ key: "home" }, { $set: { "featuredCatalog.position": featuredPosition } }, { upsert: true }),
        ...req.body.ids.flatMap((id, position) => id === "featured" ? [] : [
            Catalog.updateOne({ _id: id }, { $set: { position } }),
        ]),
    ]);
    res.json({ success: true, data: await listCatalogs() });
});

async function referencesExist(body) {
    const [categories, movies] = await Promise.all([
        body.categories?.length ? Category.countDocuments({ _id: { $in: body.categories }, isActive: true }) : 0,
        body.movies?.length ? Movie.countDocuments({ _id: { $in: body.movies }, isActive: true }) : 0,
    ]);
    return (!body.categories || categories === body.categories.length) &&
        (!body.movies || movies === body.movies.length);
}

adminCatalogRoutes.patch("/featured", validateRequest(featuredCatalogSchema), async (req, res) => {
    const settings = await SiteSettings.findOneAndUpdate(
        { key: "home" }, { $set: { featuredCatalog: req.body } }, { upsert: true, new: true },
    );
    res.json({ success: true, data: featuredCatalog(settings) });
});
adminCatalogRoutes.post("/preview", validateRequest(previewCatalogSchema), async (req, res) => {
    res.json({ success: true, data: await resolveCatalog(req.body) });
});
adminCatalogRoutes.post("/", validateRequest(createCatalogSchema), async (req, res) => {
    if (!await referencesExist(req.body)) return res.status(400).json({ success: false, message: "Choose active categories and movies." });
    const catalog = await Catalog.create(req.body);
    res.status(201).json({ success: true, data: catalog });
});
adminCatalogRoutes.patch("/:id", validateRequest(updateCatalogSchema), async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid catalog." });
    if (!await referencesExist(req.body)) return res.status(400).json({ success: false, message: "Choose active categories and movies." });
    const catalog = await Catalog.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!catalog) return res.status(404).json({ success: false, message: "Catalog not found." });
    res.json({ success: true, data: catalog });
});
adminCatalogRoutes.delete("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid catalog." });
    const catalog = await Catalog.findByIdAndDelete(req.params.id);
    if (!catalog) return res.status(404).json({ success: false, message: "Catalog not found." });
    res.json({ success: true, data: { _id: catalog._id } });
});
