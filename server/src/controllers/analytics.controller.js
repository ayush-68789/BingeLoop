import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { recordEvent, trending } from "../services/analytics.service.js";
import { getCookieOptions, getVisitorCookieSecret } from "../config/env.js";

const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function signVisitorId(visitorId) {
    return createHmac("sha256", getVisitorCookieSecret())
        .update(visitorId)
        .digest("hex");
}

function isValidSignedVisitor(visitor, sig) {
    if (
        typeof visitor !== "string" ||
        typeof sig !== "string" ||
        !UUID_V4_REGEX.test(visitor)
    ) {
        return false;
    }
    const expected = signVisitorId(visitor);
    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expectedBuf.length) {
        return false;
    }
    return timingSafeEqual(sigBuf, expectedBuf);
}

export async function submitEvent(req, res) {
    try {
        const user = req.user?._id;
        let visitor;

        if (!user) {
            const cookieVisitor = req.cookies?.bingeloopVisitor;
            const cookieSig = req.cookies?.bingeloopVisitorSig;

            if (isValidSignedVisitor(cookieVisitor, cookieSig)) {
                visitor = cookieVisitor;
            } else {
                visitor = randomUUID();
                const sig = signVisitorId(visitor);
                const maxAge = 365 * 24 * 60 * 60 * 1000;
                const cookieOpts = {
                    ...getCookieOptions("/api/analytics"),
                    maxAge,
                };
                res.cookie("bingeloopVisitorSig", sig, cookieOpts);
                res.cookie("bingeloopVisitor", visitor, cookieOpts);
            }
        }

        const result = await recordEvent(
            req.body.type,
            req.body.movie,
            user,
            visitor,
        );
        if (result.missing) {
            return res
                .status(404)
                .json({ success: false, message: "Movie not found" });
        }
        return res
            .status(200)
            .json({ success: true, recorded: result.recorded });
    } catch (error) {
        console.error("Submit analytics event error:", error.message);
        return res
            .status(500)
            .json({ success: false, message: "Unable to record event" });
    }
}

export function getTrending(hours) {
    return async (req, res) => {
        try {
            return res
                .status(200)
                .json({ success: true, data: await trending(hours) });
        } catch (error) {
            console.error("Get trending error:", error.message);
            return res.status(500).json({
                success: false,
                message: "Unable to load trending movies",
            });
        }
    };
}
