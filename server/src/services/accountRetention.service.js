import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import Watchlist from "../models/watchList.model.js";
import WatchHistory from "../models/watchHistory.model.js";
import DownloadHistory from "../models/downloadHistory.model.js";
import AnalyticsEvent from "../models/analyticsEvent.model.js";

export async function purgeAccountData(user) {
    await Promise.all([
        Session.deleteMany({ user }),
        Watchlist.deleteMany({ user }),
        WatchHistory.deleteMany({ user }),
        DownloadHistory.deleteMany({ user }),
        AnalyticsEvent.deleteMany({ user }),
    ]);
    await User.deleteOne({ _id: user, deletedAt: { $ne: null } });
}

export async function purgeExpiredAccounts(now = new Date()) {
    const accounts = await User.find({ purgeAt: { $lte: now }, deletedAt: { $ne: null } })
        .select("_id").lean();
    for (const account of accounts) {
        await purgeAccountData(account._id);
    }
}

export function startAccountRetention() {
    let running = false;
    async function run() {
        if (running) return;
        running = true;
        try {
            await purgeExpiredAccounts();
        } catch (error) {
            console.error("Account retention cleanup failed");
        } finally {
            running = false;
        }
    }
    run();
    const timer = setInterval(run, 60 * 60 * 1000);
    timer.unref();
    return timer;
}
