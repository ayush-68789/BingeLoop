import Joi from "joi";

// USER REGISTRATION
export const registerSchema = Joi.object({
    name: Joi.string().trim().min(2).max(80).required(),

    email: Joi.string().trim().lowercase().email().max(254).required(),

    password: Joi.string().min(8).max(128).required(),

    confirmPassword: Joi.string()
        .valid(Joi.ref("password"))
        .required()
        .messages({
            "any.only": "Passwords do not match",
        }),
}).unknown(false);

// USER LOGIN
export const loginSchema = Joi.object({
    email: Joi.string().trim().lowercase().email().max(254).required(),

    password: Joi.string().min(8).max(128).required(),
}).unknown(false);
