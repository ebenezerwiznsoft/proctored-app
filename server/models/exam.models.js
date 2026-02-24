import mongoose from "mongoose";

const examSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    duration: { type: Number, required: true }, // in minutes
    passPercentage: { type: Number, default: 60 }, // e.g., 60% to pass

    startTime: { type: Date },
    endTime: { type: Date },

    requireWebcam: { type: Boolean, default: false },
    requireScreenShare: { type: Boolean, default: false },
    requireMic: { type: Boolean, default: false },
    browserLock: { type: Boolean, default: false },

    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date },

    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
},
    {
        timestamps: true
    });

const Exam = mongoose.model("Exam", examSchema);

export default Exam;