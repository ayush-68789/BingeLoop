import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

const app = express();

app.use(helmet());
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
    }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV === "development") 
{
    app.use(morgan("dev"));
}

// console.log("Morgan middleware active:", process.env.NODE_ENV);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "BingeLoop API is running!",
    });
});

export default app;