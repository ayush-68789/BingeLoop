import Joi from "joi";

// VALIDATE USER LIST QUERY
export const getUsersQuerySchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(50).default(12),

    role: Joi.string().valid("user", "admin"),

    isActive: Joi.boolean(),
    scheduled: Joi.boolean(),
}).unknown(false);

// VALIDATE USER STATUS UPDATE
export const updateUserStatusSchema = Joi.object({
    isActive: Joi.boolean().required(),
}).unknown(false);
