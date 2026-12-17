import Joi from "joi";

export const createCategorySchema = Joi.object({
    name: Joi.string().trim().min(2).max(80).required(),

    slug: Joi.string().trim().lowercase().min(2).max(100).required(),

    description: Joi.string().trim().max(300).allow("").default(""),
}).unknown(false);

export const updateCategorySchema = Joi.object({
    name: Joi.string().trim().min(2).max(80),

    slug: Joi.string().trim().lowercase().min(2).max(100),

    description: Joi.string().trim().max(300).allow(""),

    isActive: Joi.boolean(),
})
    .min(1)
    .unknown(false);
