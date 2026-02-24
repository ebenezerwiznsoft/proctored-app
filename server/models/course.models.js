import mongoose from "mongoose";

const courseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    // Store references to exams, not embedded model objects
    examinations: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Exam"
    }],

    // Soft delete
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
},
    {
        timestamps: true  // auto-manages createdAt and updatedAt
    });

const Course = mongoose.model("Course", courseSchema);

export default Course;