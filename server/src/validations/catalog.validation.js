import Joi from "joi";

const id = Joi.string().hex().length(24);
const fields = {
    title: Joi.string().trim().min(1).max(100),
    mode: Joi.string().valid("manual", "category", "mixed"),
    categories: Joi.array().items(id).unique().max(100),
    movies: Joi.array().items(id).unique().max(500),
    movieOrder: Joi.array().items(id).unique().max(500),
    excludedMovies: Joi.array().items(id).unique().max(500),
    hiddenCategories: Joi.array().items(id).unique().max(100),
    position: Joi.number().integer().min(0).max(10000),
    limit: Joi.number().integer().min(1).max(50),
    isActive: Joi.boolean(),
};
export const createCatalogSchema = Joi.object({
    ...fields, title: fields.title.required(), mode: fields.mode.required(),
}).unknown(false);
export const updateCatalogSchema = Joi.object(fields).min(1).unknown(false);
export const featuredCatalogSchema = Joi.object({
    title: fields.title.required(), position: fields.position.required(),
    limit: fields.limit.required(), isActive: fields.isActive.required(),
    selectionMode: Joi.string().valid("recent", "manual", "category", "mixed"),
    categories: fields.categories, movies: fields.movies,
    movieOrder: fields.movieOrder, excludedMovies: fields.excludedMovies,
    hiddenCategories: fields.hiddenCategories,
}).unknown(false);
export const previewCatalogSchema = Joi.object({
    ...fields, title: fields.title.required(),
    mode: Joi.string().valid("recent", "manual", "category", "mixed").required(),
}).unknown(false);
export const catalogOrderSchema = Joi.object({
    ids: Joi.array().items(Joi.alternatives().try(id, Joi.string().valid("featured"))).unique().min(1).required(),
}).unknown(false);
