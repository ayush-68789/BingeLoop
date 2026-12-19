import Joi from "joi";

export const createDownloadHistorySchema = Joi.object({
    movieId: Joi.string().hex().length(24).required(),
}).unknown(false);
