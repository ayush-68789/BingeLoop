import Joi from "joi";

export const eventSchema = Joi.object({
    type: Joi.string().valid("search", "view", "watch", "download").required(),
    movie: Joi.string().hex().length(24).when("type", {
        is: "search", then: Joi.optional(), otherwise: Joi.required(),
    }),
}).unknown(false);
