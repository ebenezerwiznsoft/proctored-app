import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Users, Activity, Shield, AlertTriangle,
    ChevronLeft, Maximize2, Monitor, Camera,
    Mic, User, CheckCircle2, XCircle, FileText, CameraOff,
    Play, MessageCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const ProctorControlCenter = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { brandColor } = useBranding();
    const effectiveBrandColor = brandColor || '#4f46e5';
    const [room, setRoom] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('grid');
    const [selectedRegistration, setSelectedRegistration] = useState(null);
    const [remoteStreams, setRemoteStreams] = useState({}); // registrationId -> { camera: MediaStream, screen: MediaStream }
    const [chatMessages, setChatMessages] = useState({}); // { registrationId: [messages] }
    const [candidateProgress, setCandidateProgress] = useState({}); // registrationId -> { currentIdx, answerCount }

    // WebRTC refs (proctor side)
    const socketRef = useRef(null);
    const peersRef = useRef({}); // registrationId -> { pc, candidateSocketId }
    const joinedExamRoomsRef = useRef(new Set()); // track which exam: rooms we've already joined

    useEffect(() => {
        const fetchRoomDetails = async () => {
            try {
                const res = await api.get(`/api/proctor/room/${id}`);
                setRoom(res.data);
            } catch (err) {
                console.error("Failed to fetch room details:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchRoomDetails();

        // Only poll if the room is NOT completed
        let interval;
        if (room?.sessionStatus !== 'COMPLETED') {
            interval = setInterval(fetchRoomDetails, 10000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [id, room?.sessionStatus]);

    // ── Socket.io + WebRTC (proctor side) ────────────────────────────────────
    useEffect(() => {
        const socket = io(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000', {
            withCredentials: true
        });
        socketRef.current = socket;

        // When candidate sends us an offer
        socket.on('webrtc_offer', async ({ candidateSocketId, offer, registrationId }) => {
            if (!registrationId || !peersRef.current[registrationId]) {
                return;
            }

            peersRef.current[registrationId].candidateSocketId = candidateSocketId;

            const pc = peersRef.current[registrationId].pc;
            await pc.setRemoteDescription(new RTCSessionDescription(offer));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('webrtc_answer', { candidateSocketId, answer });
        });

        // Handle ICE candidates from candidate
        socket.on('ice_candidate', async ({ candidate, fromSocketId }) => {
            const entry = Object.values(peersRef.current).find(
                e => e.candidateSocketId === fromSocketId
            );
            if (!entry) return;
            const { pc } = entry;
            if (pc && candidate) {
                try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) { }
            }
        });

        // Handle incoming chat messages
        socket.on('receive_chat_message', ({ message, senderRole, timestamp, senderSocketId }) => {
            const regId = Object.keys(peersRef.current).find(
                id => peersRef.current[id].candidateSocketId === senderSocketId
            );

            if (regId) {
                setChatMessages(prev => ({
                    ...prev,
                    [regId]: [...(prev[regId] || []), { text: message, role: senderRole, time: timestamp }]
                }));
            }
        });

        // Handle real-time progress updates
        socket.on('candidate_progress_sync', ({ registrationId, currentIdx, answerCount }) => {
            setCandidateProgress(prev => ({
                ...prev,
                [registrationId]: { currentIdx, answerCount }
            }));
        });

        return () => {
            socket.disconnect();
            Object.values(peersRef.current).forEach(({ pc }) => pc?.close());
        };
    }, []);

    // Join exam-specific rooms once per exam ID (guarded by a Set ref to prevent duplicates)
    useEffect(() => {
        const socket = socketRef.current;
        if (socket && room?.exams) {
            room.exams.forEach(exam => {
                const examId = String(exam._id || exam);
                if (!joinedExamRoomsRef.current.has(examId)) {
                    socket.emit("join_room", `exam:${examId}`);
                    joinedExamRoomsRef.current.add(examId);
                }
            });
        }
    }, [room?.exams]);

    // Request stream for a given candidate registration
    const requestCandidateStream = (registration, force = false) => {
        const regId = registration._id;

        if (force) {
            if (peersRef.current[regId]) {
                peersRef.current[regId].pc?.close();
                delete peersRef.current[regId];
            }
            setRemoteStreams(prev => ({ ...prev, [regId]: null }));
        } else if (remoteStreams[regId]?.camera || remoteStreams[regId]?.screen) {
            return;
        }

        if (peersRef.current[regId]) {
            peersRef.current[regId].pc?.close();
            delete peersRef.current[regId];
        }

        const socket = socketRef.current;
        if (!socket) return;

        const pc = new RTCPeerConnection({
            iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        });

        peersRef.current[regId] = { pc, candidateSocketId: null };

        // Handle remote tracks
        pc.ontrack = (event) => {
            const track = event.track;
            const stream = event.streams[0];

            if (track.kind !== 'video') return; // For now only handle video tracks for these slots

            setRemoteStreams(prev => {
                const current = prev[regId] || { camera: null, screen: null };

                // Better heuristic: Screen labels usually explicit
                const isExplicitScreen = track.label.toLowerCase().includes('screen') ||
                    track.label.toLowerCase().includes('window');

                // If it's explicitly screen, assign to screen
                if (isExplicitScreen) {
                    return { ...prev, [regId]: { ...current, screen: stream } };
                }

                // If not explicit screen, first one is camera, second one (if first is already set) is screen
                if (!current.camera) {
                    return { ...prev, [regId]: { ...current, camera: stream } };
                } else if (!current.screen && current.camera.id !== stream.id) {
                    // Only assign to screen if it's a DIFFERENT stream than camera
                    return { ...prev, [regId]: { ...current, screen: stream } };
                }

                return prev;
            });
        };

        // Forward our ICE candidates to the candidate
        pc.onicecandidate = ({ candidate }) => {
            const sid = peersRef.current[regId]?.candidateSocketId;
            if (candidate && sid) {
                socket.emit('ice_candidate', { targetSocketId: sid, candidate });
            }
        };

        // Tell server to ask the candidate to send us an offer
        socket.emit('request_stream', { registrationId: regId });
    };

    const handleFlag = async (regId) => {
        try {
            await api.post(`/api/proctor/candidate/${regId}/flag`);
            // Refresh data immediately
            const res = await api.get(`/api/proctor/room/${id}`);
            setRoom(res.data);
            if (selectedRegistration?._id === regId) {
                setSelectedRegistration(res.data.candidates.find(c => c._id === regId));
            }
        } catch (err) {
            console.error("Failed to flag candidate:", err);
            alert("Failed to flag candidate.");
        }
    };

    const handleTerminate = async (regId) => {
        const reason = prompt("Enter reason for termination:");
        if (!reason) return;

        if (!window.confirm("CRITICAL: This will immediately end the student's exam. Proceed?")) return;

        try {
            await api.post(`/api/proctor/candidate/${regId}/terminate`, { reason });
            const res = await api.get(`/api/proctor/room/${id}`);
            setRoom(res.data);
            setSelectedRegistration(null); // Close modal on termination
            alert("Session terminated successfully.");
        } catch (err) {
            console.error("Failed to terminate session:", err);
            alert("Failed to terminate session.");
        }
    };

    const sendChatMessage = (registrationId, text) => {
        const socket = socketRef.current;
        if (!socket || !text.trim()) return;

        const targetSid = peersRef.current[registrationId]?.candidateSocketId;
        if (!targetSid) {
            alert("Candidate is not currently connected via Socket.io.");
            return;
        }

        socket.emit("send_chat_message", {
            targetSocketId: targetSid,
            message: text,
            senderRole: 'PROCTOR'
        });

        setChatMessages(prev => ({
            ...prev,
            [registrationId]: [...(prev[registrationId] || []), { text, role: 'PROCTOR', time: new Date() }]
        }));
    };

    const handleResolveAlert = async (alertId) => {
        try {
            await api.patch(`/api/proctor/alerts/${alertId}/resolve`);
            setRoom(prev => ({
                ...prev,
                alerts: prev.alerts.filter(a => a._id !== alertId)
            }));
        } catch (err) {
            console.error("Failed to resolve alert:", err);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-50">
                <div className="flex flex-col items-center gap-4">
                    <div
                        className="w-12 h-12 border-4 border-slate-200 border-t-transparent rounded-full animate-spin"
                        style={{ borderTopColor: effectiveBrandColor }}
                    />
                    <p className="text-slate-500 font-bold animate-pulse uppercase tracking-widest text-xs">Initializing Secure Link...</p>
                </div>
            </div>
        );
    }

    if (!room) {
        return (
            <div className="p-8 text-center">
                <p>Room not found</p>
                <button onClick={() => navigate('/proctor')} className="text-indigo-600 font-bold mt-4">Return to Dashboard</button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Top Navigation Bar */}
            <header className="bg-white border-b border-slate-100 px-8 py-4 sticky top-0 z-30 shadow-sm">
                <div className="max-w-[1800px] mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => navigate('/proctor')}
                            className="p-3 hover:bg-slate-50 rounded-2xl transition-all text-slate-400 hover:text-indigo-600 group"
                        >
                            <ChevronLeft size={24} className="group-hover:-translate-x-1 transition-transform" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-black text-slate-900 tracking-tight">{room.name}</h1>
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-md flex items-center gap-1">
                                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" />
                                    Live
                                </span>
                            </div>
                            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-0.5">Control Center • {room.exams?.[0]?.title || 'Multi-Exam Mode'}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center bg-slate-50 p-1 rounded-xl border border-slate-100">
                            <button
                                onClick={() => setActiveTab('grid')}
                                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'grid' ? 'bg-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                                style={activeTab === 'grid' ? { color: effectiveBrandColor } : undefined}
                            >
                                Candidate Grid
                            </button>
                            <button
                                onClick={() => setActiveTab('alerts')}
                                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'alerts' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                Security Alerts {room.alerts?.length > 0 && `(${room.alerts.length})`}
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 p-8 max-w-[1800px] mx-auto w-full">
                <AnimatePresence mode="wait">
                    {activeTab === 'grid' ? (
                        <motion.div
                            key="grid"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                        >
                            {/* Real Candidate Streams */}
                            {room.candidates?.map((reg) => (
                                <CandidateStreamCard
                                    key={reg._id}
                                    registration={reg}
                                    remoteStream={remoteStreams[reg._id] || null}
                                    liveProgress={candidateProgress[reg._id] || null}
                                    onRequestStream={requestCandidateStream}
                                    onOpenDetail={setSelectedRegistration}
                                />
                            ))}

                            {/* Empty State */}
                            {(!room.candidates || room.candidates.length === 0) && (
                                <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-300">
                                    <Users size={48} className="mb-4 opacity-20" />
                                    <p className="text-lg font-bold">No candidates found</p>
                                    <p className="text-sm">Candidates registered for this room's exams will appear here.</p>
                                </div>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            key="alerts"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-50 bg-slate-50/30">
                                <h3 className="text-lg font-black text-slate-800">Room Security Log</h3>
                                <p className="text-slate-400 text-sm font-medium">Real-time alerts for {room.name}</p>
                            </div>
                            <div className="divide-y divide-slate-50 max-h-[600px] overflow-y-auto custom-scrollbar">
                                {room.alerts?.length > 0 ? (
                                    room.alerts.map((alert) => (
                                        <AlertItem
                                            key={alert._id}
                                            alert={alert}
                                            onResolve={() => handleResolveAlert(alert._id)}
                                        />
                                    ))
                                ) : (
                                    <div className="p-12 text-center text-slate-400">
                                        <Shield size={32} className="mx-auto mb-3 opacity-20" />
                                        <p className="font-bold">No critical security violations detected</p>
                                        <p className="text-xs">Continuous AI monitoring is active.</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            <AnimatePresence>
                {selectedRegistration && (
                    <CandidateDetailModal
                        registration={selectedRegistration}
                        remoteStream={remoteStreams[selectedRegistration._id] || null}
                        liveProgress={candidateProgress[selectedRegistration._id] || null}
                        messages={chatMessages[selectedRegistration._id] || []}
                        onSendMessage={sendChatMessage}
                        onRequestStream={requestCandidateStream}
                        onClose={() => setSelectedRegistration(null)}
                        onFlag={() => handleFlag(selectedRegistration._id)}
                        onTerminate={() => handleTerminate(selectedRegistration._id)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

const RoomSummaryView = ({ room, onFinalize }) => {
    const { stats, candidates, alerts } = room;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-6xl mx-auto py-12 px-6"
        >
            <div className="bg-white rounded-[3rem] shadow-xl border border-slate-100 overflow-hidden">
                {/* Header Section */}
                <div className="p-12 bg-slate-900 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <span className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest text-indigo-300">Session Report • Final</span>
                            </div>
                            <h2 className="text-4xl font-black mb-2">{room.name}</h2>
                            <p className="text-slate-400 font-medium">Monitoring session concluded successfully.</p>
                        </div>
                        <button
                            onClick={onFinalize}
                            className="px-10 py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[1.5rem] font-black uppercase tracking-widest text-sm transition-all shadow-2xl shadow-indigo-500/20"
                        >
                            Finalize Session
                        </button>
                    </div>
                </div>

                {/* Statistics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-slate-100 border-b border-slate-100">
                    <div className="bg-white p-10">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Completion Rate</p>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-slate-900">{stats?.completionRate || 0}%</span>
                            <span className="text-xs font-bold text-emerald-500 mb-2">Success</span>
                        </div>
                    </div>
                    <div className="bg-white p-10">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Total Candidates</p>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-slate-900">{stats?.totalCandidates || 0}</span>
                            <Users className="text-slate-300 mb-2" size={20} />
                        </div>
                    </div>
                    <div className="bg-white p-10">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Flagged Sessions</p>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-amber-500">{stats?.totalFlagged || 0}</span>
                            <AlertTriangle className="text-amber-200 mb-2" size={20} />
                        </div>
                    </div>
                    <div className="bg-white p-10">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">High-Risk Alerts</p>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-rose-500">{stats?.highSeverityAlerts || 0}</span>
                            <Shield className="text-rose-200 mb-2" size={20} />
                        </div>
                    </div>
                </div>

                {/* Candidate List Summary */}
                <div className="p-10">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-8 flex items-center gap-3">
                        <FileText className="text-indigo-600" size={18} />
                        Candidate Final Status
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {candidates?.map(reg => (
                            <div key={reg._id} className="flex items-center justify-between p-5 bg-slate-50/50 rounded-2xl border border-slate-100 group hover:bg-white hover:shadow-xl transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center font-black text-indigo-600 border border-slate-100">
                                        {(reg.candidate?.firstName?.charAt(0) || '') + (reg.candidate?.lastName?.charAt(0) || '')}
                                    </div>
                                    <div>
                                        <p className="text-xs font-black text-slate-900 uppercase tracking-wide truncate w-40">{reg.candidate?.firstName} {reg.candidate?.lastName}</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{reg.exam?.title}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {reg.isFlagged && <div className="p-2 bg-amber-50 text-amber-500 rounded-lg"><AlertTriangle size={14} /></div>}
                                    <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${reg.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
                                        {reg.status}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

const ChatPanel = ({ messages = [], onSendMessage, registrationId }) => {
    const [inputValue, setInputValue] = useState('');
    const scrollRef = useRef(null);
    const { brandColor } = useBranding();
    const effectiveBrandColor = brandColor || '#4f46e5';

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = () => {
        if (!inputValue.trim()) return;
        onSendMessage(registrationId, inputValue);
        setInputValue('');
    };

    return (
        <div className="flex flex-col h-full bg-slate-50/50 rounded-[2rem] border border-slate-100 overflow-hidden">
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full opacity-40 text-center px-6">
                        <Activity size={32} className="mb-4 text-slate-300" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No messages yet</p>
                        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Send a message to the candidate to start the conversation</p>
                    </div>
                )}
                {messages.map((msg, i) => (
                    <div key={i} className={`flex flex-col ${msg.role === 'PROCTOR' ? 'items-end' : 'items-start'}`}>
                        <div
                            className={`max-w-[90%] px-5 py-3.5 rounded-2xl text-sm font-semibold ${msg.role === 'PROCTOR'
                                ? 'text-white rounded-tr-none shadow-lg'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                                }`}
                            style={
                                msg.role === 'PROCTOR'
                                    ? {
                                        backgroundColor: effectiveBrandColor,
                                        boxShadow: `0 10px 15px -3px ${effectiveBrandColor}33`
                                    }
                                    : undefined
                            }
                        >
                            {msg.text}
                        </div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5 px-1">
                            {msg.role === 'PROCTOR' ? 'You' : 'Candidate'} • {new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                    placeholder="Type a warning or instruction..."
                    className="flex-1 bg-slate-50 border-none rounded-xl px-5 py-3 text-xs font-bold text-slate-700 placeholder:text-slate-300 focus:ring-2 focus:ring-indigo-500/10 transition-all"
                />
                <button
                    onClick={handleSend}
                    className="p-3 text-white rounded-xl transition-all shadow-lg"
                    style={{
                        backgroundColor: effectiveBrandColor,
                        boxShadow: `0 10px 15px -3px ${effectiveBrandColor}33`
                    }}
                >
                    <Shield size={16} />
                </button>
            </div>
        </div>
    );
};

const CandidateDetailModal = ({ registration, remoteStream, liveProgress, messages, onSendMessage, onRequestStream, onClose, onFlag, onTerminate }) => {
    if (!registration) return null;
    const { candidate, exam, status, answers = [], isFlagged } = registration;
    const liveAnswerCount = liveProgress?.answerCount ?? answers?.length ?? 0;
    const liveCurrentIdx = liveProgress?.currentIdx;
    const fullName = `${candidate?.firstName || 'Unknown'} ${candidate?.lastName || ''}`;
    const webcamVideoRef = useCallback(el => {
        if (el && remoteStream?.camera) {
            el.srcObject = remoteStream.camera;
            el.play().catch(e => console.warn("Video play failed:", e));
        }
    }, [remoteStream?.camera]);

    const screenVideoRef = useCallback(el => {
        if (el && remoteStream?.screen) {
            el.srcObject = remoteStream.screen;
            el.play().catch(e => console.warn("Video play failed:", e));
        }
    }, [remoteStream?.screen]);

    const [activeView, setActiveView] = useState('activity'); // 'activity' or 'chat'
    const [isMuted, setIsMuted] = useState(true); // Default muted to avoid echo/noise

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-white rounded-[3rem] shadow-2xl w-full max-w-6xl h-[92vh] overflow-hidden flex flex-col md:flex-row"
                onClick={e => e.stopPropagation()}
            >
                {/* Left Side: Large Feed View */}
                <div className="flex-1 bg-slate-950 relative flex flex-col">
                    <div className="absolute top-6 left-6 z-20 flex flex-wrap items-center gap-3">
                        <div className="px-4 py-2 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl">
                            <p className="text-[10px] font-black text-white uppercase tracking-widest leading-none">
                                Secure Session • {registration._id.slice(-6)}
                            </p>
                        </div>
                        <div className="px-4 py-2 bg-emerald-500/20 backdrop-blur-md border border-emerald-500/20 rounded-2xl flex items-center gap-2">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest leading-none">AI Shield Active</p>
                        </div>
                        {isFlagged && (
                            <div className="px-4 py-2 bg-rose-500/20 backdrop-blur-md border border-rose-500/20 rounded-2xl flex items-center gap-2">
                                <AlertTriangle className="text-rose-500" size={12} />
                                <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest leading-none">Flagged</p>
                            </div>
                        )}
                    </div>

                    {/* Dual Feed Layout */}
                    <div className="flex-1 bg-slate-900 overflow-hidden relative">
                        {/* 1. Screen Share (Primary Background) */}
                        {exam?.requireScreenShare ? (
                            <div className="w-full h-full flex items-center justify-center bg-slate-950">
                                <video
                                    ref={screenVideoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className={`w-full h-full object-contain ${!remoteStream?.screen ? 'hidden' : ''}`}
                                />
                                {!remoteStream?.screen && (
                                    <div className="flex flex-col items-center gap-4 text-white/20">
                                        <Monitor size={80} />
                                        <p className="text-[10px] font-black uppercase tracking-widest text-center">
                                            {status === 'STARTED' ? 'Waiting for Screen Share...' : 'Candidate Offline'}
                                        </p>
                                        {status === 'STARTED' && (
                                            <button
                                                onClick={() => onRequestStream(registration)}
                                                className="mt-2 px-6 py-2 bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 text-indigo-400 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all"
                                            >
                                                Force Connect
                                            </button>
                                        )}
                                    </div>
                                )}
                                <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-black/40 backdrop-blur-md border border-white/10 rounded-xl text-[9px] font-black text-white/60 uppercase tracking-widest">
                                    Desktop Feed
                                </div>
                            </div>
                        ) : null}

                        {/* 2. Webcam Feed (Overlay if Screen exists, else full) */}
                        {exam?.requireWebcam ? (
                            <div className={`${exam?.requireScreenShare
                                ? 'absolute bottom-20 right-8 w-64 aspect-[4/3] rounded-3xl border-2 border-white/10 shadow-2xl overflow-hidden bg-slate-900 z-40'
                                : 'w-full h-full flex items-center justify-center bg-slate-950'
                                }`}>
                                <video
                                    ref={webcamVideoRef}
                                    autoPlay
                                    playsInline
                                    muted={isMuted}
                                    className={`w-full h-full ${exam?.requireScreenShare ? 'object-contain' : 'object-cover'} ${!remoteStream?.camera ? 'hidden' : ''}`}
                                />
                                {!remoteStream?.camera && (
                                    <div className="flex flex-col items-center gap-4 text-white/20 h-full justify-center">
                                        <User size={exam?.requireScreenShare ? 30 : 60} />
                                        <p className="text-[8px] font-black uppercase tracking-widest text-center">
                                            {status === 'STARTED' ? 'Waiting for Camera...' : 'Offline'}
                                        </p>
                                    </div>
                                )}
                                <div className="absolute bottom-3 left-3 px-2 py-1 bg-black/40 backdrop-blur-md border border-white/10 rounded-lg text-[8px] font-black text-white/60 uppercase tracking-widest">
                                    Candidate
                                </div>
                            </div>
                        ) : null}

                        {/* Force Reset Control */}
                        <div className="absolute top-6 right-6 z-30">
                            <button
                                onClick={() => onRequestStream(registration, true)}
                                className="px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest transition-all"
                                title="Force renegotiate WebRTC connection"
                            >
                                Re-sync Streams
                            </button>
                        </div>

                        {/* Fallback if neither is required but we're in modal */}
                        {(!exam?.requireWebcam && !exam?.requireScreenShare) && (
                            <div className="flex-1 flex items-center justify-center">
                                <p className="text-white/20 font-black uppercase tracking-widest">Live Monitoring Disabled for this Exam</p>
                            </div>
                        )}
                    </div>

                    <div className="absolute bottom-8 left-8 flex items-center gap-4 z-20">
                        <button
                            onClick={() => setIsMuted(!isMuted)}
                            className={`p-4 rounded-[1.5rem] backdrop-blur-md border transition-all ${!isMuted ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-400' : 'bg-black/40 border-white/10 text-white/40 hover:text-white'}`}
                        >
                            <Mic size={20} />
                        </button>
                    </div>
                </div>

                {/* Right Side: Sidebar Information */}
                <div className="w-full md:w-[500px] border-l border-slate-100 flex flex-col bg-white">
                    {/* Header */}
                    <div className="p-8 border-b border-slate-50 flex items-start justify-between">
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 leading-tight">{fullName}</h2>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-1">{exam?.title}</p>
                        </div>
                        <button onClick={onClose} className="p-3 hover:bg-slate-50 rounded-2xl transition-all text-slate-400">
                            <ChevronLeft size={24} className="rotate-180" />
                        </button>
                    </div>

                    <div className="flex-1 overflow-hidden flex flex-col p-8">
                        {/* Session Stats */}
                        <div className="grid grid-cols-2 gap-4 mb-8 shrink-0">
                            <div className="bg-slate-50 rounded-[2rem] p-5 border border-slate-100/50">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                                <p className="text-sm font-black text-indigo-600 uppercase">{status}</p>
                            </div>
                            <div className="bg-slate-50 rounded-[2rem] p-5 border border-slate-100/50">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Progress</p>
                                <p className="text-sm font-black text-slate-800">{liveAnswerCount} Answers</p>
                                {liveCurrentIdx !== undefined && liveCurrentIdx !== null && (
                                    <p className="text-[9px] font-bold text-indigo-500 uppercase mt-1">Currently Viewing Q{liveCurrentIdx + 1}</p>
                                )}
                            </div>
                        </div>

                        {activeView === 'activity' ? (
                            <div className="space-y-4 flex-1 flex flex-col min-h-0">
                                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                    <Activity size={14} className="text-indigo-500" />
                                    Session Activity Log
                                </h3>
                                <div className="space-y-4 pt-2 overflow-y-auto custom-scrollbar flex-1">
                                    <div className="flex gap-4 group">
                                        <div className="w-px bg-slate-100 relative">
                                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-500" />
                                        </div>
                                        <div className="flex-1 pb-4">
                                            <p className="text-xs font-bold text-slate-700">Exam Session Signed</p>
                                            <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-tight">System • Hardware Verified</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4 group">
                                        <div className="w-px bg-slate-100 relative">
                                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-indigo-500" />
                                        </div>
                                        <div className="flex-1 pb-4">
                                            <p className="text-xs font-bold text-slate-700">Started Attempt</p>
                                            <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-tight">Active Tracking ON</p>
                                        </div>
                                    </div>
                                    {status === 'COMPLETED' && (
                                        <div className="flex gap-4 group">
                                            <div className="w-px bg-slate-100 relative">
                                                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-blue-500" />
                                            </div>
                                            <div className="flex-1 pb-4">
                                                <p className="text-xs font-bold text-slate-700">Paper Finalized & Submitted</p>
                                                <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-tight">System timestamp recorded</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col min-h-0">
                                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                                    <Shield size={14} className="text-indigo-500" />
                                    Intervention Chat
                                </h3>
                                <ChatPanel
                                    registrationId={registration._id}
                                    messages={messages}
                                    onSendMessage={onSendMessage}
                                />
                            </div>
                        )}
                    </div>

                    {/* Footer Actions */}
                    <div className="p-8 bg-slate-50/50 border-t border-slate-100 grid grid-cols-2 gap-3">
                        <button
                            onClick={() => setActiveView(activeView === 'chat' ? 'activity' : 'chat')}
                            disabled={status === 'COMPLETED'}
                            className={`px-6 py-4 border rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${status === 'COMPLETED' ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed' :
                                activeView === 'chat'
                                    ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            {activeView === 'chat' ? 'View Logs' : 'Message'}
                        </button>
                        <button
                            onClick={onFlag}
                            disabled={status === 'COMPLETED'}
                            className={`px-6 py-4 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all shadow-lg ${status === 'COMPLETED' ? 'bg-slate-100 text-slate-300 shadow-none cursor-not-allowed border border-slate-200' :
                                isFlagged
                                    ? 'bg-amber-500 text-white shadow-amber-200'
                                    : 'bg-rose-500 text-white shadow-rose-200 hover:bg-rose-600'
                                }`}
                        >
                            {isFlagged ? 'Unflag Session' : 'Flag Session'}
                        </button>
                        <button
                            onClick={onTerminate}
                            disabled={status === 'COMPLETED'}
                            className={`px-6 py-4 col-span-2 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${status === 'COMPLETED'
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-200'
                                }`}
                        >
                            Terminate Session
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
};

const CandidateStreamCard = ({ registration, remoteStream, liveProgress, onRequestStream, onOpenDetail }) => {
    const { candidate, exam, status, answers = [] } = registration;
    const liveAnswerCount = liveProgress?.answerCount ?? answers?.length ?? 0;
    const liveCurrentIdx = liveProgress?.currentIdx;
    const fullName = `${candidate?.firstName || 'Unknown'} ${candidate?.lastName || ''}`;
    const initials = (candidate?.firstName?.charAt(0) || '') + (candidate?.lastName?.charAt(0) || '');
    const [viewMode, setViewMode] = useState('camera'); // 'camera' or 'screen'
    const { brandColor } = useBranding();
    const effectiveBrandColor = brandColor || '#4f46e5';
    const videoRef = useCallback(el => {
        if (!el) return;
        const stream = viewMode === 'screen' ? remoteStream?.screen : remoteStream?.camera;
        if (stream) {
            el.srcObject = stream;
            el.play().catch(e => console.warn("Thumbnail play failed:", e));
        }
        else el.srcObject = null;
    }, [remoteStream, viewMode]);

    const statusConfig = {
        STARTED: { color: 'text-emerald-500', label: 'Live • Monitoring' },
        PENDING: { color: 'text-amber-500', label: 'Waiting to Start' },
        COMPLETED: { color: 'text-blue-500', label: 'Exam Finished' },
        CANCELLED: { color: 'text-rose-500', label: 'Disconnected' }
    };

    const currentStatus = statusConfig[status] || statusConfig.PENDING;

    return (
        <motion.div
            whileHover={{ y: -4 }}
            className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden group border-b-4"
            style={{ borderBottomColor: `${effectiveBrandColor}22` }}
        >
            {/* Stream Header */}
            <div className="p-4 flex items-center justify-between border-b border-slate-50">
                <div className="flex items-center gap-3">
                    <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs relative"
                        style={{ backgroundColor: `${effectiveBrandColor}15`, color: effectiveBrandColor }}
                    >
                        {initials}
                        {registration.isFlagged && (
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-500 rounded-full border-2 border-white flex items-center justify-center">
                                <AlertTriangle size={6} className="text-white" />
                            </div>
                        )}
                    </div>
                    <div>
                        <p className="text-xs font-black text-slate-800 tracking-tight truncate w-32">{fullName}</p>
                        <p className={`text-[10px] ${currentStatus.color} font-bold uppercase tracking-widest`}>{currentStatus.label}</p>
                    </div>
                </div>
                <button
                    onClick={(e) => { e.stopPropagation(); onOpenDetail(registration); }}
                    className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 transition-colors"
                >
                    <Maximize2 size={14} />
                </button>
            </div>

            {/* Video / Placeholder */}
            <div className="aspect-video bg-slate-900 relative flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10" />

                {/* Overlay Controls */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-20 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all">
                    <div className="flex gap-1.5 grayscale brightness-200 contrast-200">
                        {exam?.requireWebcam && (
                            <button
                                onClick={(e) => { e.stopPropagation(); setViewMode('camera'); if (!remoteStream?.camera) onRequestStream(registration); }}
                                className={`p-1.5 backdrop-blur-md rounded-lg transition-colors ${viewMode === 'camera' && remoteStream?.camera ? 'text-white' : 'bg-black/40 text-white/60 hover:text-white'}`}
                                style={
                                    viewMode === 'camera' && remoteStream?.camera
                                        ? { backgroundColor: effectiveBrandColor }
                                        : undefined
                                }
                                title="View Camera"
                            >
                                <Camera size={12} />
                            </button>
                        )}
                        {exam?.requireScreenShare && (
                            <button
                                onClick={(e) => { e.stopPropagation(); setViewMode('screen'); if (!remoteStream?.screen) onRequestStream(registration); }}
                                className={`p-1.5 backdrop-blur-md rounded-lg transition-colors ${viewMode === 'screen' && remoteStream?.screen ? 'text-white' : 'bg-black/40 text-white/60 hover:text-white'}`}
                                style={
                                    viewMode === 'screen' && remoteStream?.screen
                                        ? { backgroundColor: effectiveBrandColor }
                                        : undefined
                                }
                                title="View Screen"
                            >
                                <Monitor size={12} />
                            </button>
                        )}
                        <div
                            className={`p-1.5 backdrop-blur-md rounded-lg transition-colors ${exam?.requireMic ? 'text-white' : 'bg-black/40 text-white/20'}`}
                            style={exam?.requireMic ? { backgroundColor: effectiveBrandColor } : undefined}
                        >
                            <Mic size={12} />
                        </div>
                    </div>
                </div>

                {/* Exam Title */}
                <div className="absolute top-3 left-3 z-20">
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-black/40 backdrop-blur-md border border-white/20 rounded-lg max-w-[150px]">
                        <span className="text-[9px] text-white font-bold uppercase tracking-widest leading-none truncate">{exam?.title}</span>
                    </div>
                </div>

                {/* AI Badge */}
                <div className="absolute top-3 right-3 z-20">
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-black/40 backdrop-blur-md border border-white/20 rounded-lg">
                        <div className={`w-1.5 h-1.5 ${status === 'STARTED' ? 'bg-emerald-500' : 'bg-slate-500'} rounded-full`} />
                        <span className="text-[9px] text-white font-bold uppercase tracking-widest leading-none">AI Shield {status === 'STARTED' ? 'ON' : 'OFF'}</span>
                    </div>
                </div>

                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover absolute inset-0 ${(viewMode === 'camera' ? !remoteStream?.camera : !remoteStream?.screen) ? 'hidden' : ''}`}
                />
                {(viewMode === 'camera' ? !remoteStream?.camera : !remoteStream?.screen) && (
                    <div className="flex flex-col items-center gap-2 opacity-40 cursor-pointer" onClick={() => onRequestStream(registration)}>
                        {viewMode === 'camera' ? <User size={40} className="text-white" /> : <Monitor size={40} className="text-white" />}
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">
                            {status === 'STARTED' ? 'Click to Feed' : 'No feed'}
                        </span>
                    </div>
                )}
            </div>

            {/* Footer Status */}
            <div className="p-4 bg-slate-50/50 flex items-center justify-between">
                <div className="flex gap-3">
                    <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Progress</span>
                        <span className="text-xs font-bold text-slate-700">{liveAnswerCount} Qs</span>
                        {liveCurrentIdx !== undefined && liveCurrentIdx !== null && (
                            <span className="text-[8px] font-bold text-indigo-500 uppercase">Q{liveCurrentIdx + 1} now</span>
                        )}
                    </div>
                    <div className="flex flex-col border-l border-slate-200 pl-3">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</span>
                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">{status}</span>
                    </div>
                </div>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${status === 'COMPLETED' ? 'bg-blue-50 text-blue-500' : 'bg-slate-100 text-slate-400'}`}>
                    {status === 'COMPLETED' ? <CheckCircle2 size={16} /> : <Activity size={16} />}
                </div>
            </div>
        </motion.div>
    );
};

const AlertItem = ({ alert, onResolve }) => {
    const candidateName = alert.candidate ? `${alert.candidate.firstName} ${alert.candidate.lastName}` : 'Unknown Candidate';
    const timeString = new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const typeLabels = {
        WINDOW_BLUR: "Window Shift Detected",
        TAB_SWITCH: "Possible Tab Switch",
        FULLSCREEN_EXIT: "Fullscreen Exit",
        MULTIPLE_FACES: "Multiple People Detected",
        NO_FACE: "Candidate Not Visible",
        PROHIBITED_OBJECT: "Prohibited Object Detected",
        PROCTOR_FLAG: "Proctor Flag Applied",
        TERMINATION: "Session Terminated by Proctor"
    };

    return (
        <div className="p-6 hover:bg-slate-50/50 transition-colors flex items-start gap-5 group">
            <div className={`p-3 rounded-2xl border group-hover:scale-110 transition-transform ${alert.severity === 'CRITICAL' || alert.severity === 'HIGH'
                ? 'bg-rose-50 text-rose-500 border-rose-100'
                : 'bg-amber-50 text-amber-500 border-amber-100'
                }`}>
                <AlertTriangle size={20} />
            </div>
            <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-black text-slate-800">{typeLabels[alert.type] || alert.type}</h4>
                    <span className="text-[10px] font-bold text-slate-400">{timeString}</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mb-3">
                    Candidate <span className="font-bold text-slate-700">{candidateName}</span>: {alert.details}
                </p>
                <div className="flex items-center gap-3">
                    <button className="text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-700">View Details</button>
                    <span className="text-slate-200">•</span>
                    <button
                        onClick={onResolve}
                        className="text-[10px] font-black uppercase tracking-widest text-emerald-600 hover:text-emerald-700"
                    >
                        Resolve Flag
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProctorControlCenter;
