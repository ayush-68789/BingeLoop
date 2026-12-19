import "dotenv/config";
import mongoose from "mongoose";

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");

try {
    await mongoose.connect(process.env.MONGODB_URI);
    const movies = mongoose.connection.collection("movies");
    const exists = await mongoose.connection.db.listCollections({ name: "movies" }).hasNext();
    const indexes = exists ? await movies.indexes() : [];
    const current = indexes.find((index) => index.key?._fts === "text");
    if (current && (current.language_override !== "_textIndexLanguage" || current.default_language !== "none")) {
        if (current.weights?.title === undefined || current.weights?.description === undefined ||
            Object.keys(current.weights).length !== 2) {
            throw new Error("Unexpected movie text index. Review its definition before rebuilding.");
        }
        await movies.dropIndex(current.name);
    }
    await movies.createIndex(
        { title: "text", description: "text" },
        { default_language: "none", language_override: "_textIndexLanguage" },
    );
    console.log("Movie text index is ready.");
} finally {
    await mongoose.disconnect();
}
