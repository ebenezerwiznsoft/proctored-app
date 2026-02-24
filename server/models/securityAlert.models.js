import mongoose from "mongoose";

const securityAlertSchema = new mongoose.Schema({
    candidate: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    exam: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Exam",
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ["WINDOW_BLUR", "TAB_SWITCH", "FULLSCREEN_EXIT", "MULTIPLE_FACES", "NO_FACE", "PROHIBITED_OBJECT", "PROCTOR_FLAG", "TERMINATION"]
    },
    severity: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
        default: "MEDIUM"
    },
    details: {
        type: String,
        required: true
    },
    isResolved: {
        type: Boolean,
        default: false
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

const SecurityAlert = mongoose.model("SecurityAlert", securityAlertSchema);

export default SecurityAlert;
