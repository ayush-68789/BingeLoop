import Joi from "joi";

export const siteSettingsSchema = Joi.object({
    homeVideoUrl: Joi.string().trim().uri({ scheme: ["https", "http"] }).max(2048).allow(""),
    pageCopy: Joi.object({
        homeIntro: Joi.string().trim().max(500).required(),
        browseHeading: Joi.string().trim().max(150).required(),
        loginHeading: Joi.string().trim().max(100).required(),
        registerHeading: Joi.string().trim().max(100).required(),
        profileLabel: Joi.string().trim().max(80).required(),
        introHeading: Joi.string().trim().max(100),
        catalogHeading: Joi.string().trim().max(100),
        closingHeading: Joi.string().trim().max(100),
    }),
    design: Joi.object({
        palette: Joi.string().valid("theme", "rose", "amber", "teal", "violet"),
        typography: Joi.string().valid("default", "modern", "classic"),
        corners: Joi.string().valid("default", "square", "rounded"),
        heroLayout: Joi.string().valid("split", "centered"),
        sectionOrder: Joi.string().valid("intro-first", "catalog-first"),
        petals: Joi.boolean(),
        showIntroduction: Joi.boolean(),
        showCatalog: Joi.boolean(),
        showClosing: Joi.boolean(),
    }).min(1),
}).min(1).unknown(false);
