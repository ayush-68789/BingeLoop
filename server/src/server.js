import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { ensureAdminFromEnv } from "./config/bootstrapAdmin.js";
import { startAccountRetention } from "./services/accountRetention.service.js";

const PORT = process.env.PORT || 5050;

const startServer = async () => {
    try {
        await connectDB();
        await ensureAdminFromEnv();
        startAccountRetention();
        app.listen(PORT, () => {
            console.log(`BingeLoop server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
};

startServer();
