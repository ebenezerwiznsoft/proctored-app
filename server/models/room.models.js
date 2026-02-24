import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    proctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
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

const Room = mongoose.model("Room", roomSchema);

export default Room;
