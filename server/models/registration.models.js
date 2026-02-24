import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema({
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
    status: {
        type: String,
        enum: ["PENDING", "STARTED", "COMPLETED", "CANCELLED"],
        default: "PENDING"
    },
    startTime: {
        type: Date
    },
    endTime: {
        type: Date
    },
    answers: [{
        question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
        selectedOption: String,
        isCorrect: Boolean,
        points: Number
    }],
    score: {
        type: Number,
        default: 0
    },
    passed: {
        type: Boolean
    },
    isFlagged: {
        type: Boolean,
        default: false
    },
    isTerminated: {
        type: Boolean,
        default: false
    },
    terminationReason: {
        type: String
    }
}, {
    timestamps: true
});

// Compound index to ensure a candidate is registered for an exam only once
registrationSchema.index({ candidate: 1, exam: 1 }, { unique: true });

const Registration = mongoose.model("Registration", registrationSchema);

export default Registration;
