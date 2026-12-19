import Joi from "joi";

// STREAMING LINK VALIDATION
const streamingLinkSchema = Joi.object({
    quality: Joi.string().valid("480p", "720p", "1080p", "2160p").required(),
    provider: Joi.string().trim().min(2).max(100).required(),
    url: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048).required(),
    _id: Joi.string().hex().length(24),
    isActive: Joi.boolean().default(true),
}).unknown(false);

// DOWNLOAD LINK VALIDATION
const downloadLinkSchema = Joi.object({
    quality: Joi.string().valid("480p", "720p", "1080p", "2160p").required(),
    provider: Joi.string().trim().min(2).max(100).required(),
    url: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048).required(),
    _id: Joi.string().hex().length(24),
    isActive: Joi.boolean().default(true),
}).unknown(false);

// CREATE MOVIE VALIDATION
export const createMovieSchema = Joi.object({
    title: Joi.string().trim().min(1).max(150).required(),

    description: Joi.string().trim().min(1).max(3000).required(),

    poster: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048).required(),

    backdrop: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048).allow(""),

    releaseYear: Joi.number()
        .integer()
        .min(1888)
        .max(new Date().getFullYear() + 10)
        .required(),

    duration: Joi.number().integer().min(1).required(),

    language: Joi.string().trim().min(2).max(50).required(),

    categories: Joi.array()
        .items(Joi.string().hex().length(24))
        .min(1)
        .required()
        .unique(),

    cast: Joi.array().items(Joi.string().trim().min(2).max(100)).default([]),

    director: Joi.string().trim().min(2).max(100).required(),

    quality: Joi.array()
        .items(Joi.string().valid("480p", "720p", "1080p", "2160p"))
        .default([]),

    streamingLinks: Joi.array().items(streamingLinkSchema).default([]),

    downloadLinks: Joi.array().items(downloadLinkSchema).default([]),
}).unknown(false);

// UPDATE MOVIE VALIDATION
export const updateMovieSchema = Joi.object({
    title: Joi.string().trim().min(1).max(150),

    description: Joi.string().trim().min(1).max(3000),

    poster: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048),

    backdrop: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048).allow(""),

    releaseYear: Joi.number()
        .integer()
        .min(1888)
        .max(new Date().getFullYear() + 10),

    duration: Joi.number().integer().min(1),

    language: Joi.string().trim().min(2).max(50),

    categories: Joi.array().items(Joi.string().hex().length(24)).min(1).unique(),

    cast: Joi.array().items(Joi.string().trim().min(2).max(100)),

    director: Joi.string().trim().min(2).max(100),

    quality: Joi.array().items(
        Joi.string().valid("480p", "720p", "1080p", "2160p"),
    ),

    streamingLinks: Joi.array().items(streamingLinkSchema),

    downloadLinks: Joi.array().items(downloadLinkSchema),

    isActive: Joi.boolean(),
})
    .min(1)
    .unknown(false);
