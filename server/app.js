import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { createServer } from "http";
import { Server } from "socket.io";
import route from "./route.js";
import cors from "cors";
import errorMiddleware from "./middlewares/error.middleware.js";

const app = express();
const httpServer = createServer(app);

const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
    : ['http://localhost:5173'];

const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true
    }
});

mongoose.connect(process.env.MONGO_URL)
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.log(err));

const corsOptions = {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

// Socket.io Logic
// Map: registrationId -> socket.id  (tracks which socket is a given candidate's session)
const candidateSockets = {};

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    // ── Room join ──────────────────────────────────────────────
    socket.on("join_room", (roomId) => {
        socket.join(roomId);
        console.log(`User ${socket.id} joined room: ${roomId}`);
    });

    // ── Candidate registers their socket for WebRTC lookup ────
    // Emitted by ExamEnvironment once webcam is ready
    socket.on("candidate_ready", ({ registrationId, examId }) => {
        candidateSockets[registrationId] = socket.id;
        if (examId) {
            socket.join(`exam:${examId}`);
            console.log(`Candidate ${socket.id} joined exam room: exam:${examId}`);
        }
        console.log(`Candidate socket registered: ${registrationId} -> ${socket.id}`);
    });

    // ── Proctor requests stream from a specific candidate ─────
    // proctorSocketId -> registrationId map so we can include it in the offer
    socket.on("request_stream", ({ registrationId }) => {
        const targetSocketId = candidateSockets[registrationId];
        if (targetSocketId) {
            // Tell the candidate who wants the stream (so it can send the offer back)
            io.to(targetSocketId).emit("stream_requested", {
                proctorSocketId: socket.id,
                registrationId
            });
        }
    });

    // ── WebRTC Offer (candidate → proctor) ────────────────────
    // We relay the offer and include registrationId so proctor can match it
    socket.on("webrtc_offer", ({ proctorSocketId, offer, registrationId }) => {
        io.to(proctorSocketId).emit("webrtc_offer", {
            candidateSocketId: socket.id,
            offer,
            registrationId   // ← proctor needs this to find the right RTCPeerConnection
        });
    });

    // ── WebRTC Answer (proctor → candidate) ───────────────────
    socket.on("webrtc_answer", ({ candidateSocketId, answer }) => {
        io.to(candidateSocketId).emit("webrtc_answer", {
            answer,
            proctorSocketId: socket.id
        });
    });

    // ── ICE Candidates (both directions) ─────────────────────
    socket.on("ice_candidate", ({ targetSocketId, candidate }) => {
        io.to(targetSocketId).emit("ice_candidate", { candidate, fromSocketId: socket.id });
    });

    // ── Real-Time Chat Relays ────────────────────────────────
    socket.on("send_chat_message", ({ targetSocketId, targetRegistrationId, message, senderRole }) => {
        // If proctor is sending to candidate, we look up candidate socket via registrationId
        const finalTargetId = targetSocketId || candidateSockets[targetRegistrationId];

        if (finalTargetId) {
            io.to(finalTargetId).emit("receive_chat_message", {
                message,
                senderSocketId: socket.id,
                senderRole, // 'PROCTOR' or 'CANDIDATE'
                timestamp: new Date()
            });
        }
    });

    // ── Progress Updates (candidate → proctors) ─────────────
    socket.on("progress_update", ({ registrationId, examId, currentIdx, answerCount }) => {
        if (examId) {
            // Broadcast to the exam room so all proctors monitoring this exam get the update
            socket.to(`exam:${examId}`).emit("candidate_progress_sync", {
                registrationId,
                currentIdx,
                answerCount
            });
        }
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
        // Clean up candidate registration
        for (const [regId, sid] of Object.entries(candidateSockets)) {
            if (sid === socket.id) {
                delete candidateSockets[regId];
                break;
            }
        }
    });
});

// Make io accessible in routes if needed
app.set("io", io);

app.use(express.static('public'));
app.use('/api', route)

app.use(errorMiddleware)

httpServer.listen(process.env.PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${process.env.PORT}`);
});

