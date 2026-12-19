import Joi from "joi";

// VALIDATE START WATCHING REQUEST
export const createWatchHistorySchema = Joi.object({
    movieId: Joi.string().hex().length(24).required(),

    progress: Joi.number().min(0).max(100).default(0),
}).unknown(false);

// VALIDATE WATCH PROGRESS UPDATE
export const updateWatchHistorySchema = Joi.object({
    progress: Joi.number().min(0).max(100).required(),
}).unknown(false);
