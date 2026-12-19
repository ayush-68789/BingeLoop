import express from "express";
import { siteSettingsSchema } from "../validations/siteSettings.validation.js";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import SiteSettings from "../models/siteSettings.model.js";
import { authenticateAdmin, authorizeAdmin } from "../middleware/auth.middleware.js";
import validateRequest from "../middleware/validateRequest.js";

const router = express.Router();
const videoUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 30 * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
        if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.mimetype)) {
            return callback(new Error("Unsupported video format"));
        }
        callback(null, true);
    },
});
router.get("/", async (req, res) => {
    const settings = await SiteSettings.findOne({ key: "home" }).lean();
    return res.json({ success: true, data: { homeVideoUrl: settings?.homeVideoUrl || "", pageCopy: settings?.pageCopy || {}, design: settings?.design || {} } });
});

router.post("/video", authenticateAdmin, authorizeAdmin, (req, res) => {
    videoUpload.single("video")(req, res, async (error) => {
        if (error || !req.file) {
            return res.status(400).json({ success: false, message: "Choose an MP4, WebM or MOV video up to 30 MB." });
        }
        if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
            return res.status(503).json({ success: false, message: "Video storage is not configured." });
        }
        try {
            cloudinary.config({
                cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
                api_key: process.env.CLOUDINARY_API_KEY,
                api_secret: process.env.CLOUDINARY_API_SECRET,
            });
            const result = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { resource_type: "video", folder: "bingeloop/home" },
                    (uploadError, result) => uploadError ? reject(uploadError) : resolve(result),
                );
                stream.end(req.file.buffer);
            });
            return res.status(201).json({ success: true, data: { url: result.secure_url } });
        } catch {
            return res.status(502).json({ success: false, message: "Video upload failed." });
        }
    });
});

router.patch("/", authenticateAdmin, authorizeAdmin, validateRequest(siteSettingsSchema), async (req, res) => {
    const settings = await SiteSettings.findOneAndUpdate(
        { key: "home" },
        { $set: req.body },
        { upsert: true, new: true, runValidators: true },
    );
    return res.json({ success: true, data: { homeVideoUrl: settings.homeVideoUrl, pageCopy: settings.pageCopy || {}, design: settings.design || {} } });
});

export default router;
