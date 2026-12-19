const validateQuery = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query, {
            abortEarly: false,
            convert: true,
            stripUnknown: false,
        });

        if (error) {
            return res.status(400).json({
                success: false,
                message: "Invalid query parameters",
                errors: error.details.map((detail) => detail.message),
            });
        }

        res.locals.validatedQuery = value;

        next();
    };
};

export default validateQuery;
