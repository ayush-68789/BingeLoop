import "dotenv/config";
import mongoose from "mongoose";

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
try {
    await mongoose.connect(process.env.MONGODB_URI);
    for (const name of ["movies", "categories"]) {
        if (!(await mongoose.connection.db.listCollections({ name }).hasNext())) continue;
        const collection = mongoose.connection.collection(name);
        const indexes = await collection.indexes();
        for (const index of indexes) {
            if (Object.keys(index.key).length === 1 && index.key.slug) {
                await collection.dropIndex(index.name);
            }
        }
        const result = await collection.updateMany({ slug: { $exists: true } }, { $unset: { slug: "" } });
        console.log(`${name}: removed ${result.modifiedCount} legacy slugs`);
    }
} finally {
    await mongoose.disconnect();
}
