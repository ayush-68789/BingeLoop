import Joi from "joi";

// UPDATE USER PROFILE
export const updateProfileSchema = Joi.object({
    name: Joi.string().trim().min(2).max(80),

    email: Joi.string().trim().email().max(254).lowercase(),
})
    .min(1)
    .unknown(false);

// CHANGE PASSWORD
export const changePasswordSchema = Joi.object({
    currentPassword: Joi.string().min(8).max(128).required(),

    newPassword: Joi.string().min(8).max(128).required(),
}).unknown(false);
