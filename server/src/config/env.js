const DEFAULT_SALT_ROUNDS = 12;
const DEFAULT_ACCESS_EXPIRES_IN = "15m";
const DEFAULT_REFRESH_EXPIRES_DAYS = 7;

export function getAccessSecret(tokenType) {
    const userSecret = process.env.JWT_ACCESS_SECRET;
    const adminSecret = process.env.JWT_ADMIN_ACCESS_SECRET;

    if (tokenType === "admin") {
        if (!adminSecret) {
            throw new Error("JWT_ADMIN_ACCESS_SECRET is not configured");
        }
        if (userSecret && adminSecret === userSecret) {
            throw new Error(
                "JWT_ADMIN_ACCESS_SECRET must be different from JWT_ACCESS_SECRET",
            );
        }
        return adminSecret;
    }

    if (!userSecret) {
        throw new Error("JWT_ACCESS_SECRET is not configured");
    }
    if (adminSecret && adminSecret === userSecret) {
        throw new Error(
            "JWT_ADMIN_ACCESS_SECRET must be different from JWT_ACCESS_SECRET",
        );
    }
    return userSecret;
}

export function getAccessExpiresIn() {
    return process.env.JWT_ACCESS_EXPIRES_IN || DEFAULT_ACCESS_EXPIRES_IN;
}

export function getRefreshExpiresDays() {
    const raw = Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS);
    if (!Number.isFinite(raw) || raw <= 0) {
        return DEFAULT_REFRESH_EXPIRES_DAYS;
    }
    return raw;
}

export function getSaltRounds() {
    const raw = Number(process.env.BCRYPT_SALT_ROUNDS ?? process.env.SALT);
    if (!Number.isInteger(raw) || raw < 10 || raw > 15) {
        return DEFAULT_SALT_ROUNDS;
    }
    return raw;
}

export function getCookieOptions(cookiePath, expires) {
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: cookiePath,
    };
    if (expires) {
        options.expires = expires;
    }
    return options;
}

export function getVisitorCookieSecret() {
    if (process.env.VISITOR_COOKIE_SECRET) {
        return process.env.VISITOR_COOKIE_SECRET;
    }
    if (process.env.JWT_ACCESS_SECRET) {
        return process.env.JWT_ACCESS_SECRET;
    }
    if (process.env.NODE_ENV === "production") {
        throw new Error("VISITOR_COOKIE_SECRET is not configured");
    }
    return "bingeloop-dev-visitor-secret";
}
