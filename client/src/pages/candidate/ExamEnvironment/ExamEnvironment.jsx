import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Clock, Shield, Send, ChevronLeft,
    ChevronRight, AlertCircle, Maximize2,
    CheckCircle2, Loader2, Camera, CameraOff,
    MessageCircle, X, Minimize2, Paperclip, Smile
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const ExamEnvironment = () => {
    const { registrationId } = useParams();
    const { brandName, logoUrl, brandColor } = useBranding();
    const navigate = useNavigate();

    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState([]);
    const answersRef = useRef([]);
    const [timeLeft, setTimeLeft] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [examId, setExamId] = useState(null);
    const [camError, setCamError] = useState(false);
    const [messages, setMessages] = useState([]);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [proctorSocketId, setProctorSocketId] = useState(null);
    const [examSettings, setExamSettings] = useState({});
    const [screenStream, setScreenStream] = useState(null);
    const [showLockWarning, setShowLockWarning] = useState(false);
    const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

    // WebRTC refs
    const localVideoRef = useRef(null);
    const localStreamRef = useRef(null);
    const screenStreamRef = useRef(null);
    const socketRef = useRef(null);
    const peersRef = useRef({}); // proctorSocketId -> RTCPeerConnection

    const effectiveBrandColor = brandColor || '#4f46e5';

    const fetchExam = useCallback(async () => {
        try {
            const res = await api.post(`/api/candidate/exam/${registrationId}/start`);
            setQuestions(res.data.questions);
            setExamId(res.data.examId);
            setExamSettings({
                requireWebcam: res.data.requireWebcam,
                requireScreenShare: res.data.requireScreenShare,
                requireMic: res.data.requireMic,
                browserLock: res.data.browserLock
            });
            const end = new Date(res.data.endTime);
            const now = new Date();
            const diff = Math.floor((end - now) / 1000);
            setTimeLeft(diff > 0 ? diff : 0);
            setLoading(false);
        } catch (err) {
            console.error(err);
            navigate('/candidate');
        }
    }, [registrationId, navigate]);

    useEffect(() => { fetchExam(); }, [fetchExam]);

    // ── WebRTC: capture + signaling ──────────────────────────────────────────
    useEffect(() => {
        if (loading) return;

        // 1. Capture Media (Webcam, Screen, Mic)
        const startMedia = async () => {
            try {
                if (examSettings.requireWebcam || examSettings.requireMic) {
                    const stream = await navigator.mediaDevices.getUserMedia({
                        video: examSettings.requireWebcam ? true : false,
                        audio: examSettings.requireMic ? true : false
                    });
                    localStreamRef.current = stream;
                    if (localVideoRef.current && examSettings.requireWebcam) localVideoRef.current.srcObject = stream;
                }
                if (examSettings.requireScreenShare) {
                    let screen;
                    let attempts = 0;
                    while (true) {
                        screen = await navigator.mediaDevices.getDisplayMedia({
                            video: {
                                displaySurface: 'monitor', // Prefer full screen
                                frameRate: { ideal: 30 }
                            },
                            audio: false,
                            // Chrome-specific: hide browser tab option, prefer monitor
                            selfBrowserSurface: 'exclude',
                            surfaceSwitching: 'exclude',
                            systemAudio: 'exclude'
                        });

                        // Validate that the user chose a full monitor, not a window/tab
                        const videoTrack = screen.getVideoTracks()[0];
                        const settings = videoTrack?.getSettings();
                        const surface = settings?.displaySurface;

                        if (surface && surface !== 'monitor') {
                            // Stop the partial-share stream and prompt retry
                            screen.getTracks().forEach(t => t.stop());
                            attempts++;
                            const retry = window.confirm(
                                `You selected a ${surface === 'browser' ? 'browser tab' : 'window'}. \n\n` +
                                `This exam requires you to share your ENTIRE SCREEN (the monitor). \n\n` +
                                `Please click OK to try again, then select "Entire Screen" in the share dialog.`
                            );
                            if (!retry) {
                                setCamError(true);
                                throw new Error('Screen share cancelled by user.');
                            }
                            continue; // Retry
                        }
                        break; // Accepted monitor share
                    }
                    screenStreamRef.current = screen;
                    setScreenStream(screen);
                }
            } catch (err) {
                console.warn('Media capture failed:', err);
                setCamError(true);
            }
        };
        startMedia();

        // 2. Connect to Socket.io
        const socket = io(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000', {
            withCredentials: true
        });
        socketRef.current = socket;
        // NOTE: candidate_ready is emitted in a separate useEffect below,
        // once examId is known (fetchExam is async, examId is null here).

        // 3. Signaling: Handle stream requests
        socket.on('stream_requested', async ({ proctorSocketId }) => {
            // Close existing PC if any (cleanup for re-sync)
            if (peersRef.current[proctorSocketId]) {
                peersRef.current[proctorSocketId].close();
            }

            const pc = new RTCPeerConnection({
                iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            });
            peersRef.current[proctorSocketId] = pc;

            // Add webcam tracks
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(track => {
                    pc.addTrack(track, localStreamRef.current);
                });
            }
            // Add screen tracks
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach(track => {
                    pc.addTrack(track, screenStreamRef.current);
                });
            }

            pc.onicecandidate = ({ candidate }) => {
                if (candidate) {
                    socket.emit('ice_candidate', { targetSocketId: proctorSocketId, candidate });
                }
            };

            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('webrtc_offer', { proctorSocketId, offer, registrationId });
        });

        socket.on('webrtc_answer', async ({ answer, proctorSocketId }) => {
            const pc = peersRef.current[proctorSocketId] || Object.values(peersRef.current)[0];
            if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
        });

        socket.on('ice_candidate', async ({ candidate, fromSocketId }) => {
            const pc = peersRef.current[fromSocketId];
            if (pc && candidate) {
                try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) { }
            }
        });

        socket.on('receive_chat_message', ({ message, senderRole, timestamp, senderSocketId }) => {
            setMessages(prev => [...prev, { text: message, role: senderRole, time: timestamp }]);
            setProctorSocketId(senderSocketId);
            setIsChatOpen(true);
            setUnreadCount(0);
        });

        // 4. Force Termination sync
        socket.on('exam_ended', ({ message }) => {
            alert(message || "This exam has ended.");
            handleSubmit(true); // Force auto-submit
        });

        return () => {
            socket.disconnect();
            localStreamRef.current?.getTracks().forEach(t => t.stop());
            screenStreamRef.current?.getTracks().forEach(t => t.stop());
            Object.values(peersRef.current).forEach(pc => pc.close());
        };
    }, [loading, registrationId, examSettings.requireWebcam, examSettings.requireScreenShare]);

    // Emit candidate_ready once both the socket AND examId are available.
    // This is separate because fetchExam() is async and examId arrives after socket connects.
    useEffect(() => {
        if (!examId || !socketRef.current) return;
        const socket = socketRef.current;
        const emitReady = () => {
            socket.emit('candidate_ready', { registrationId, examId });
        };
        if (socket.connected) {
            emitReady();
        } else {
            socket.on('connect', emitReady);
        }
        return () => {
            socket.off('connect', emitReady);
        };
    }, [examId, registrationId]);

    // Security Monitoring: Detection for window shifts
    // Security Monitoring: Detection for window shifts AND Browser Lock
    useEffect(() => {
        if (loading || !examId) return;

        // 1. Existing Blur Listener (Window Switch)
        const handleBlur = async () => {
            try {
                await api.post('/api/candidate/exam/alert', {
                    examId,
                    type: 'WINDOW_BLUR',
                    details: 'Candidate switched window or shifted focus away from the exam tab.',
                    severity: 'MEDIUM'
                });
            } catch (err) {
                console.error("Failed to log security violation:", err);
            }
        };

        window.addEventListener('blur', handleBlur);

        // 2. Browser Lock Enforcement
        let lockCleanup = () => { };

        if (examSettings.browserLock) {
            // A. Request Full Screen immediately
            const enterFullScreen = async () => {
                try {
                    if (!document.fullscreenElement) {
                        await document.documentElement.requestFullscreen();
                    }
                } catch (e) {
                    console.warn("Full screen request denied/failed:", e);
                }
            };
            const handleUserInteraction = () => enterFullScreen();
            // Try immediately, but browsers block unauthorized fullscreen unless triggered by user event.
            // So we also attach to click/keydown to force it on first interaction.
            enterFullScreen();
            window.addEventListener('click', handleUserInteraction, { once: true });
            window.addEventListener('keydown', handleUserInteraction, { once: true });

            // B. Block Context Menu & Copy/Paste
            const preventDefault = (e) => e.preventDefault();
            window.addEventListener('contextmenu', preventDefault);
            window.addEventListener('copy', preventDefault);
            window.addEventListener('cut', preventDefault);
            window.addEventListener('paste', preventDefault);
            window.addEventListener('selectstart', preventDefault); // Block text selection

            // C. Block common devtools/print keys
            const blockKeys = (e) => {
                if (
                    e.key === 'F12' ||
                    (e.ctrlKey && e.shiftKey && e.key === 'I') || // DevTools
                    (e.ctrlKey && e.key === 'p') || // Print
                    e.key === 'PrintScreen'
                ) {
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                }
            };
            window.addEventListener('keydown', blockKeys);

            // D. Monitor Full Screen Exit
            // D. Monitor Full Screen Exit
            const handleFullScreenChange = async () => {
                if (!document.fullscreenElement) {
                    // User exited full screen - Log Violation!
                    setShowLockWarning(true); // Show warning immediately
                    try {
                        await api.post('/api/candidate/exam/alert', {
                            examId,
                            type: 'FULL_SCREEN_EXIT',
                            details: 'Candidate exited full screen mode during browser-locked exam.',
                            severity: 'HIGH'
                        });
                    } catch (err) { console.error(err); }
                }
            };
            document.addEventListener('fullscreenchange', handleFullScreenChange);

            lockCleanup = () => {
                window.removeEventListener('click', handleUserInteraction);
                window.removeEventListener('keydown', handleUserInteraction);
                window.removeEventListener('contextmenu', preventDefault);
                window.removeEventListener('copy', preventDefault);
                window.removeEventListener('cut', preventDefault);
                window.removeEventListener('paste', preventDefault);
                window.removeEventListener('selectstart', preventDefault);
                window.removeEventListener('keydown', blockKeys);
                document.removeEventListener('fullscreenchange', handleFullScreenChange);
            };
        }

        return () => {
            window.removeEventListener('blur', handleBlur);
            lockCleanup();
            if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
        };
    }, [loading, examId, examSettings.browserLock]);

    // Timer logic
    useEffect(() => {
        if (timeLeft <= 0 || loading) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(true); // Auto-submit when time is up
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [timeLeft, loading]);

    const handleOptionSelect = (option) => {
        const questionId = questions[currentIdx]._id;
        setAnswers(prev => {
            const entryIdx = prev.findIndex(a => a.questionId === questionId);
            const newAnswers = [...prev];
            if (entryIdx >= 0) {
                newAnswers[entryIdx] = { questionId, selectedOption: option };
            } else {
                newAnswers.push({ questionId, selectedOption: option });
            }
            // Sync with ref for real-time socket access
            answersRef.current = newAnswers;
            // Persist to localStorage
            localStorage.setItem(`exam_answers_${registrationId}`, JSON.stringify(newAnswers));
            return newAnswers;
        });
    };

    // Load persisted answers on mount
    useEffect(() => {
        if (!loading && questions.length > 0) {
            const saved = localStorage.getItem(`exam_answers_${registrationId}`);
            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    setAnswers(parsed);
                    answersRef.current = parsed;
                } catch (e) {
                    console.error("Failed to parse saved answers", e);
                }
            }
        }
    }, [loading, questions.length, registrationId]);

    const handleSubmit = async (isAuto = false) => {
        if (submitting) return;
        if (!isAuto) {
            setShowSubmitConfirm(true);
            return;
        }

        setShowSubmitConfirm(false);
        setSubmitting(true);
        // Use ref value if current answers state might be stale (e.g. in socket callback)
        const finalAnswers = isAuto ? (answersRef.current.length > 0 ? answersRef.current : answers) : answers;

        try {
            await api.post(`/api/candidate/exam/${registrationId}/submit`, { answers: finalAnswers });
            localStorage.removeItem(`exam_answers_${registrationId}`); // Clear cache on success
            navigate('/candidate', { state: { submitted: true } }); // Pass success state
        } catch (err) {
            console.error(err);
            alert("Submission failed. Please try again.");
            setSubmitting(false);
        }
    };

    // Emit real-time progress updates via socket
    useEffect(() => {
        if (socketRef.current && socketRef.current.connected) {
            socketRef.current.emit("progress_update", {
                registrationId,
                examId,
                currentIdx,
                answerCount: answers.length
            });
        }
    }, [currentIdx, answers.length, registrationId, examId]);

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const sendChatMessage = (text) => {
        if (!text.trim() || !socketRef.current) return;

        socketRef.current.emit("send_chat_message", {
            targetSocketId: proctorSocketId, // The proctor who messaged us
            message: text,
            senderRole: 'CANDIDATE'
        });

        setMessages(prev => [...prev, { text, role: 'CANDIDATE', time: new Date() }]);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center">
                <Loader2 size={48} className="text-white/20 animate-spin" />
            </div>
        );
    }

    const currentQuestion = questions[currentIdx];
    const selectedOption = answers.find(a => a.questionId === currentQuestion?._id)?.selectedOption;

    return (
        <div className="h-screen bg-slate-50 flex flex-col overflow-hidden">
            {/* Minimal High-Stress Header */}
            <header className="bg-white border-b border-slate-100 px-8 py-4 shrink-0 z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {/* Dynamic Logo Container */}
                        <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg overflow-hidden border border-slate-100"
                            style={{
                                boxShadow: brandColor ? `0 8px 15px -3px ${brandColor}33` : ''
                            }}
                        >
                            {logoUrl ? (
                                <img
                                    src={logoUrl}
                                    alt="Logo"
                                    className="w-full h-full object-contain p-1.5"
                                />
                            ) : (
                                <Shield className="text-white" size={20} />
                            )}
                        </div>

                        <div>
                            <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none mb-1">
                                {brandName || 'Secure Session'}
                            </h2>
                            <div className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                    AI Monitoring Active
                                </span>
                            </div>
                        </div>


                    </div>

                    <div className={`flex items-center gap-3 px-6 py-2.5 rounded-2xl border ${timeLeft < 300 ? 'bg-rose-50 border-rose-100 text-rose-500' : 'bg-slate-50 border-slate-100 text-slate-700'} transition-colors`}>
                        <Clock size={18} className={timeLeft < 300 ? 'animate-pulse' : ''} />
                        <span className="text-xl font-black tabular-nums tracking-tighter">{formatTime(timeLeft)}</span>
                    </div>

                    <button
                        onClick={() => !submitting && setShowSubmitConfirm(true)}
                        disabled={submitting}
                        className="flex items-center gap-2 px-6 py-3 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
                        style={{
                            backgroundColor: submitting ? '#020617' : effectiveBrandColor,
                            boxShadow: submitting ? undefined : `0 10px 15px -3px ${effectiveBrandColor}33`
                        }}
                    >
                        {submitting ? 'Encrypting...' : 'Submit Session'}
                        {!submitting && <Send size={14} />}
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 flex overflow-hidden">
                {/* Lateral Navigation Sidebar */}
                <aside className="w-80 bg-white border-r border-slate-100 overflow-y-auto hidden xl:block p-8">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Question Palette</p>
                    <div className="grid grid-cols-4 gap-3">
                        {questions.map((_, i) => {
                            const isAnswered = answers.some(a => a.questionId === questions[i]._id);
                            const isActive = currentIdx === i;
                            return (
                                <button
                                    key={i}
                                    onClick={() => setCurrentIdx(i)}
                                    className={`h-11 rounded-xl font-black text-xs transition-all ${isActive
                                        ? 'text-white shadow-lg'
                                        : isAnswered
                                            ? 'text-slate-700'
                                            : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                                        }`}
                                    style={
                                        isActive
                                            ? {
                                                backgroundColor: effectiveBrandColor,
                                                boxShadow: `0 10px 15px -3px ${effectiveBrandColor}33`
                                            }
                                            : isAnswered
                                                ? {
                                                    backgroundColor: 'var(--primary-light)',
                                                    color: effectiveBrandColor
                                                }
                                                : {}
                                    }
                                >
                                    {i + 1}
                                </button>
                            );
                        })}
                    </div>

                    {examSettings.requireWebcam && (
                        <div className="mt-12 p-6 bg-slate-50 rounded-3xl border border-slate-100 border-dashed">
                            <div className="flex items-center gap-2 mb-3">
                                {camError ? <CameraOff size={18} className="text-rose-300" /> : <Camera size={18} className="text-indigo-400" />}
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    {camError ? 'Camera Unavailable' : 'Webcam Feed'}
                                </p>
                            </div>
                            <div className="aspect-video bg-slate-900 rounded-xl relative overflow-hidden flex items-center justify-center">
                                {camError ? (
                                    <div className="text-center px-4">
                                        <CameraOff size={28} className="text-slate-600 mx-auto mb-2" />
                                        <p className="text-[10px] text-slate-500 font-bold">Camera access denied</p>
                                    </div>
                                ) : (
                                    <>
                                        <video
                                            ref={localVideoRef}
                                            autoPlay
                                            muted
                                            playsInline
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-1 bg-black/50 rounded-lg">
                                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                            <span className="text-[9px] text-white font-bold uppercase tracking-widest">Live</span>
                                        </div>
                                    </>
                                )}
                            </div>
                            <p className="text-[9px] text-slate-400 font-medium text-center mt-2">
                                {camError ? 'Enable camera for full proctoring' : 'Visible to proctor · Encrypted'}
                            </p>
                        </div>
                    )}
                </aside>

                {/* Question Area */}
                <div className="flex-1 overflow-y-auto p-8 lg:p-12 scroll-smooth">
                    <div className="max-w-3xl mx-auto py-12">
                        <p
                            className="text-[10px] font-black uppercase tracking-widest mb-4"
                            style={{ color: effectiveBrandColor }}
                        >
                            Question {currentIdx + 1} of {questions.length}
                        </p>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentIdx}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.2 }}
                            >
                                <h1 className="text-2xl font-black text-slate-800 mb-12 leading-tight">
                                    {currentQuestion?.text}
                                </h1>

                                <div className="space-y-4">
                                    {currentQuestion?.options.map((option, idx) => {
                                        const isSelected = selectedOption === option;
                                        return (
                                            <button
                                                key={idx}
                                                onClick={() => handleOptionSelect(option)}
                                                className={`w-full p-6 text-left rounded-[1.5rem] border-2 transition-all flex items-center justify-between group ${isSelected
                                                    ? 'text-slate-900'
                                                    : 'bg-white border-slate-100 text-slate-600 hover:border-slate-200 hover:bg-slate-50/50'
                                                    }`}
                                                style={
                                                    isSelected
                                                        ? {
                                                            backgroundColor: 'var(--primary-light)',
                                                            borderColor: effectiveBrandColor
                                                        }
                                                        : {}
                                                }
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div
                                                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${isSelected
                                                            ? 'text-white'
                                                            : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'
                                                            }`}
                                                        style={
                                                            isSelected
                                                                ? { backgroundColor: effectiveBrandColor }
                                                                : {}
                                                        }
                                                    >
                                                        {String.fromCharCode(65 + idx)}
                                                    </div>
                                                    <span className="text-sm font-bold">{option}</span>
                                                </div>
                                                {isSelected && (
                                                    <CheckCircle2
                                                        size={24}
                                                        style={{ color: effectiveBrandColor }}
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </motion.div>
                        </AnimatePresence>

                        <div className="flex items-center justify-between mt-16 pt-8 border-t border-slate-100">
                            <button
                                onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                                disabled={currentIdx === 0}
                                className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 disabled:opacity-0 transition-all"
                            >
                                <ChevronLeft size={18} />
                                Previous Question
                            </button>

                            <button
                                onClick={() => {
                                    if (currentIdx === questions.length - 1) setShowSubmitConfirm(true);
                                    else setCurrentIdx(prev => prev + 1);
                                }}
                                className="flex items-center gap-3 px-8 py-4 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg transition-all transform active:scale-95"
                                style={
                                    currentIdx === questions.length - 1
                                        ? {
                                            backgroundColor: effectiveBrandColor,
                                            boxShadow: `0 10px 15px -3px ${effectiveBrandColor}33`
                                        }
                                        : {
                                            backgroundColor: effectiveBrandColor,
                                            boxShadow: `0 10px 15px -3px ${effectiveBrandColor}33`
                                        }
                                }
                            >
                                {currentIdx === questions.length - 1 ? 'Finish Exam' : 'Save & Continue'}
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            {/* Floating Chat Interface */}
            {/* Browser Lock Warning Modal */}
            <AnimatePresence>
                {showLockWarning && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl text-center border-4 border-rose-500"
                        >
                            <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6">
                                <AlertCircle size={40} />
                            </div>
                            <h3 className="text-2xl font-black text-slate-800 mb-2">Browser Lock Violation</h3>
                            <p className="text-slate-600 font-medium mb-8">
                                You have exited Full Screen mode. This is a security violation and has been logged.
                                <br /><br />
                                <span className="text-rose-600 font-bold">You must return to Full Screen to continue the exam.</span>
                            </p>
                            <button
                                onClick={() => {
                                    const enter = async () => {
                                        try {
                                            await document.documentElement.requestFullscreen();
                                            setShowLockWarning(false);
                                        } catch (e) { console.warn(e); }
                                    };
                                    enter();
                                }}
                                className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-rose-500/30"
                            >
                                I Understand & Return to Exam
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Submit confirmation modal */}
            <AnimatePresence>
                {showSubmitConfirm && (
                    <motion.div
                        className="fixed inset-0 z-[200] flex items-center justify-center p-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !submitting && setShowSubmitConfirm(false)}
                    >
                        <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
                        <motion.div
                            className="relative w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 border border-slate-100 dark:border-slate-700"
                            initial={{ opacity: 0, scale: 0.95, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 12 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-start gap-4">
                                <div
                                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                                    style={{ backgroundColor: `${effectiveBrandColor}18`, color: effectiveBrandColor }}
                                >
                                    <Send size={22} />
                                </div>
                                <div className="space-y-1 flex-1 min-w-0">
                                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                        Submit exam?
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                                        Your answers will be submitted and the session will end. This action cannot be undone.
                                    </p>
                                    <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-2">
                                        You’ve answered <span className="font-black" style={{ color: effectiveBrandColor }}>{answers.length}</span> of {questions.length} questions.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => !submitting && setShowSubmitConfirm(false)}
                                    disabled={submitting}
                                    className="px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-xl transition-all disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSubmit(true)}
                                    disabled={submitting}
                                    className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl transition-all shadow-lg disabled:opacity-60 disabled:cursor-not-allowed hover:opacity-95 active:scale-[0.98]"
                                    style={{
                                        backgroundColor: effectiveBrandColor,
                                        boxShadow: `0 10px 20px -5px ${effectiveBrandColor}44`
                                    }}
                                >
                                    {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={16} />}
                                    {submitting ? 'Submitting...' : 'Yes, submit'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <CandidateChat
                messages={messages}
                isOpen={isChatOpen}
                unreadCount={unreadCount}
                onToggle={() => {
                    setIsChatOpen(!isChatOpen);
                    setUnreadCount(0);
                }}
                onSend={sendChatMessage}
            />
        </div>
    );
};

const CandidateChat = ({ messages, isOpen, onToggle, onSend, unreadCount }) => {
    const [inputValue, setInputValue] = useState('');
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isOpen]);

    const handleSend = () => {
        if (!inputValue.trim()) return;
        onSend(inputValue);
        setInputValue('');
    };

    return (
        <div className="fixed bottom-8 right-8 z-[100] flex flex-col items-end">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="w-80 h-[450px] bg-white rounded-[2rem] shadow-2xl border border-slate-100 flex flex-col overflow-hidden mb-4"
                    >
                        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-indigo-500 rounded-xl flex items-center justify-center">
                                    <Shield size={16} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest leading-none mb-1">Live Support</p>
                                    <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-tight">Connected to Proctor</p>
                                </div>
                            </div>
                            <button onClick={onToggle} className="p-2 hover:bg-white/10 rounded-lg transition-all">
                                <Minimize2 size={16} />
                            </button>
                        </div>

                        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar bg-slate-50/50">
                            {messages.length === 0 && (
                                <div className="h-full flex flex-col items-center justify-center text-center opacity-40 px-4">
                                    <MessageCircle size={32} className="mb-3 text-slate-300" />
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Direct Message</p>
                                    <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Any messages from the proctor will appear here</p>
                                </div>
                            )}
                            {messages.map((msg, i) => (
                                <div key={i} className={`flex flex-col ${msg.role === 'CANDIDATE' ? 'items-end' : 'items-start'}`}>
                                    <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-[11px] font-bold ${msg.role === 'CANDIDATE'
                                        ? 'bg-indigo-600 text-white rounded-tr-none'
                                        : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none shadow-sm'
                                        }`}>
                                        {msg.text}
                                    </div>
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-1 px-1">
                                        {msg.role === 'CANDIDATE' ? 'You' : 'Proctor'} • {new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
                            <input
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Message proctor..."
                                className="flex-1 bg-slate-50 border-none rounded-xl px-4 py-2.5 text-[11px] font-bold text-slate-700 placeholder:text-slate-300 focus:ring-2 focus:ring-indigo-500/10 transition-all"
                            />
                            <button
                                onClick={handleSend}
                                className="p-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all"
                            >
                                <Send size={14} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onToggle}
                className={`relative w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl transition-all ${isOpen ? 'bg-slate-900 text-white rotate-90' : 'bg-indigo-600 text-white'
                    }`}
            >
                {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
                {unreadCount > 0 && !isOpen && (
                    <span className="absolute -top-2 -right-2 w-6 h-6 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-4 border-slate-50 animate-bounce">
                        {unreadCount}
                    </span>
                )}
            </motion.button>
        </div>
    );
};

export default ExamEnvironment;
