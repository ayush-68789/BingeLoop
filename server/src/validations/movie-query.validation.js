import Joi from "joi";

export const movieQuerySchema = Joi.object({
    search: Joi.string().trim().max(100),

    category: Joi.string().hex().length(24),

    year: Joi.number()
        .integer()
        .min(1888)
        .max(new Date().getFullYear() + 10),

    language: Joi.string().trim().min(2).max(50),

    quality: Joi.string().valid("480p", "720p", "1080p", "2160p"),

    sort: Joi.string()
        .valid("newest", "oldest", "title", "releaseYear")
        .default("newest"),

    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(50).default(12),
}).unknown(false);
