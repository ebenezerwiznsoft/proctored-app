import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
    text: {
        type: String,
        required: [true, "Question text is required"]
    },
    options: [{
        type: String,
        required: [true, "At least two options are required"]
    }],
    correctAnswer: {
        type: String,
        required: [true, "Correct answer is required"]
    },
    marks: {
        type: Number,
        default: 1
    },
    exam: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Exam',
        required: true
    },
    type: {
        type: String,
        enum: ['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER'],
        default: 'MCQ'
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    deletedAt: {
        type: Date,
        default: null
    }   
}, {
    timestamps: true
});

const Question = mongoose.model("Question", questionSchema);

export default Question;
