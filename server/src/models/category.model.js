import mongoose from 'mongoose' ;
const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            unique: true,
            maxlength: 80,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 100,
        },

        description: {
            type: String,
            default: "",
            trim: true,
            maxlength: 300,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    },
);

const Category = mongoose.model("Category", categorySchema) ; 
export default Category ;