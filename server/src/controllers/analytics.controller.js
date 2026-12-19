import { randomUUID } from "node:crypto";
import { recordEvent, trending } from "../services/analytics.service.js";

export async function submitEvent(req, res) {
    try {
        let visitor = req.cookies.bingeloopVisitor;
        if (!visitor || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitor)) {
            visitor = randomUUID();
            res.cookie("bingeloopVisitor", visitor, {
                httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
                maxAge: 365 * 24 * 60 * 60 * 1000,
            });
        }
        const user = req.user?._id;
        const result = await recordEvent(req.body.type, req.body.movie, user, visitor);
        if (result.missing) return res.status(404).json({ success: false, message: "Movie not found" });
        return res.status(200).json({ success: true, recorded: result.recorded });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to record event" });
    }
}

export function getTrending(hours) {
    return async (req, res) => {
        try {
            return res.status(200).json({ success: true, data: await trending(hours) });
        } catch (error) {
            return res.status(500).json({ success: false, message: "Unable to load trending movies" });
        }
    };
}
