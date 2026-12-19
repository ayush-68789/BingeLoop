import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { authenticateAdmin, authorizeAdmin } from "../middleware/auth.middleware.js";

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
            return callback(new Error("Choose a JPEG, PNG or WebP image"));
        }
        callback(null, true);
    },
});

router.post("/", authenticateAdmin, authorizeAdmin, (req, res) => {
    upload.single("poster")(req, res, async (error) => {
        if (error) {
            const message = error.code === "LIMIT_FILE_SIZE"
                ? "Poster must be 5 MB or smaller"
                : "Choose one JPEG, PNG or WebP image";
            return res.status(400).json({ success: false, message });
        }
        if (!req.file) return res.status(400).json({ success: false, message: "Poster file is required" });
        if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
            return res.status(503).json({ success: false, message: "Poster storage is not configured" });
        }
        try {
            cloudinary.config({
                cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
                api_key: process.env.CLOUDINARY_API_KEY,
                api_secret: process.env.CLOUDINARY_API_SECRET,
            });
            const result = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { folder: "bingeloop/posters", resource_type: "image" },
                    (uploadError, result) => uploadError ? reject(uploadError) : resolve(result),
                );
                stream.end(req.file.buffer);
            });
            return res.status(201).json({ success: true, data: { url: result.secure_url } });
        } catch {
            return res.status(502).json({ success: false, message: "Poster upload failed" });
        }
    });
});

export default router;
