const registeredStores = [];

export function resetAllRateLimiters() {
    for (const store of registeredStores) {
        store.clear();
    }
}

export function createRateLimiter({
    windowMs = 15 * 60 * 1000,
    max = 100,
    message = "Too many requests, please try again later",
    keyGenerator = (req) => req.ip || req.socket?.remoteAddress || "unknown",
} = {}) {
    const store = new Map();
    registeredStores.push(store);

    const cleanupInterval = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of store.entries()) {
            if (entry.resetAt <= now) {
                store.delete(key);
            }
        }
    }, Math.min(windowMs, 60 * 1000));
    cleanupInterval.unref();

    return (req, res, next) => {
        const key = String(keyGenerator(req) || "unknown");
        const now = Date.now();

        let entry = store.get(key);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            store.set(key, entry);
        }

        entry.count += 1;

        const remaining = Math.max(0, max - entry.count);
        res.setHeader("X-RateLimit-Limit", String(max));
        res.setHeader("X-RateLimit-Remaining", String(remaining));
        res.setHeader(
            "X-RateLimit-Reset",
            String(Math.ceil(entry.resetAt / 1000)),
        );

        if (entry.count > max) {
            const retryAfterSeconds = Math.max(
                1,
                Math.ceil((entry.resetAt - now) / 1000),
            );
            res.setHeader("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({
                success: false,
                message,
            });
        }

        next();
    };
}

export const apiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 300,
    message: "Too many requests, please try again later",
});

export const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: "Too many authentication attempts, please try again later",
});

export const loginAccountLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyGenerator: (req) => {
        const ip = req.ip || req.socket?.remoteAddress || "unknown";
        const email =
            typeof req.body?.email === "string"
                ? req.body.email.trim().toLowerCase()
                : "";
        return `${ip}:${email}`;
    },
    message: "Too many login attempts, please try again later",
});

export const refreshLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: "Too many token refresh requests, please try again later",
});

export const passwordChangeLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    keyGenerator: (req) =>
        req.user?._id?.toString() ||
        req.ip ||
        req.socket?.remoteAddress ||
        "unknown",
    message: "Too many password change attempts, please try again later",
});

export const analyticsLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 30,
    message: "Too many analytics events, please slow down",
});
