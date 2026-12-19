function hasUnsafeMongoKey(value, depth = 0) {
    if (depth > 20 || value === null || typeof value !== "object") {
        return false;
    }

    if (Array.isArray(value)) {
        return value.some((item) => hasUnsafeMongoKey(item, depth + 1));
    }

    for (const key of Object.keys(value)) {
        if (key.startsWith("$") || key.includes(".")) {
            return true;
        }
        if (hasUnsafeMongoKey(value[key], depth + 1)) {
            return true;
        }
    }

    return false;
}

export function rejectMongoOperators(req, res, next) {
    if (
        hasUnsafeMongoKey(req.body) ||
        hasUnsafeMongoKey(req.query) ||
        hasUnsafeMongoKey(req.params)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid request parameters",
        });
    }

    next();
}
