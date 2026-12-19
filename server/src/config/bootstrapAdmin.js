import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import { getSaltRounds } from "./env.js";

export async function ensureAdminFromEnv() {
    const rawEmail = process.env.ADMIN_EMAIL;
    const rawPassword = process.env.ADMIN_PASSWORD;

    if (!rawEmail || !rawPassword) {
        return null;
    }

    const email = rawEmail.trim().toLowerCase();
    if (rawPassword.length < 8) {
        throw new Error("ADMIN_PASSWORD must be at least 8 characters long");
    }

    const name = (process.env.ADMIN_NAME || "BingeLoop Admin").trim();
    const saltRounds = getSaltRounds();

    const existing = await User.findOne({ email }).select("+password");

    if (!existing) {
        const hashedPassword = await bcrypt.hash(rawPassword, saltRounds);
        return User.create({
            name,
            email,
            password: hashedPassword,
            role: "admin",
            isActive: true,
        });
    }

    let changed = false;
    if (existing.role !== "admin") {
        existing.role = "admin";
        changed = true;
    }
    if (!existing.isActive) {
        existing.isActive = true;
        changed = true;
    }

    const matches = await bcrypt.compare(rawPassword, existing.password);
    if (!matches) {
        existing.password = await bcrypt.hash(rawPassword, saltRounds);
        existing.tokenVersion = (existing.tokenVersion ?? 0) + 1;
        changed = true;
    }

    if (changed) {
        await existing.save();
    }

    return existing;
}
