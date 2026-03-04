import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    proctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    exams: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Exam"
    }],
    isActive: {
        type: Boolean,
        default: true
    },
    isDeleted: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Partial index: Uniqueness only enforced for non-deleted rooms
roomSchema.index({ name: 1 }, {
    unique: true,
    partialFilterExpression: { isDeleted: false }
});

const Room = mongoose.model("Room", roomSchema);

export default Room;
