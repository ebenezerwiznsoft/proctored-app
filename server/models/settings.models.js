import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
    brandName: {
        type: String,
        default: "ProctoredExam"
    },
    logoUrl: {
        type: String,
        default: ""
    },
    brandColor: {
        type: String,
        default: "#2563eb" // Default blue-600
    },
    theme: {
        type: String,
        enum: ["light", "dark"],
        default: "light"
    }
}, { timestamps: true });

export default mongoose.model("Settings", settingsSchema);
