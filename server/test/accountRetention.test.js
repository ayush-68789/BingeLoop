import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/user.model.js";
import Session from "../src/models/session.model.js";
import Watchlist from "../src/models/watchList.model.js";
import WatchHistory from "../src/models/watchHistory.model.js";
import DownloadHistory from "../src/models/downloadHistory.model.js";
import AnalyticsEvent from "../src/models/analyticsEvent.model.js";
import { purgeExpiredAccounts } from "../src/services/accountRetention.service.js";

test("expired account cleanup removes related records before the account", async (t) => {
    const now = new Date();
    const id = "507f1f77bcf86cd799439011";
    const order = [];
    const find = t.mock.method(User, "find", () => ({
        select() { return this; }, lean: async () => [{ _id: id }],
    }));
    for (const model of [Session, Watchlist, WatchHistory, DownloadHistory, AnalyticsEvent]) {
        t.mock.method(model, "deleteMany", async (filter) => {
            assert.equal(filter.user, id);
            order.push("related");
        });
    }
    t.mock.method(User, "deleteOne", async (filter) => {
        assert.equal(order.length, 5);
        assert.equal(filter._id, id);
        order.push("account");
    });
    await purgeExpiredAccounts(now);
    assert.deepEqual(find.mock.calls[0].arguments[0].purgeAt, { $lte: now });
    assert.equal(order.at(-1), "account");
});
