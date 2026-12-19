import Joi from "joi";

const fields = {
    quality: Joi.string().valid("480p", "720p", "1080p", "2160p"),
    provider: Joi.string().trim().min(2).max(100),
    url: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048),
    isActive: Joi.boolean(),
};
export const createLinkSchema = Joi.object({
    quality: fields.quality.required(),
    provider: fields.provider.required(),
    url: fields.url.required(),
    isActive: fields.isActive.default(true),
}).unknown(false);
export const updateLinkSchema = Joi.object(fields).min(1).unknown(false);
