import React, { useState, useEffect } from 'react';
import {
    Users, Monitor, AlertTriangle, CheckCircle2,
    Activity, Shield, Bell, Timer, ExternalLink,
    Search, Filter, MoreVertical, LayoutGrid, List, History
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const ProctorDashboard = () => {
    const { brandColor } = useBranding();
    const navigate = useNavigate();
    const [rooms, setRooms] = useState([]);
    const [stats, setStats] = useState({ activeStudents: 0, flags: 0, roomsCount: 0 });
    const [loading, setLoading] = useState(true);
    const [socket, setSocket] = useState(null);
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        // Initialize Socket
        const newSocket = io(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000', {
            withCredentials: true
        });
        setSocket(newSocket);

        const fetchDashboardData = async () => {
            try {
                const [roomsRes, statsRes] = await Promise.all([
                    api.get('/api/proctor/my-rooms'),
                    api.get('/api/proctor/stats')
                ]);

                const now = new Date();
                // Only show rooms with at least one upcoming or currently live exam
                const activeRooms = roomsRes.data.data.filter(room => {
                    if (!room.exams || room.exams.length === 0) return true; // Empty rooms stay visible
                    return room.exams.some(exam => exam.endTime && new Date(exam.endTime) > now);
                });

                setRooms(activeRooms);
                setStats(statsRes.data);

                // Join active room channels only
                activeRooms.forEach(room => {
                    newSocket.emit('join_room', room._id);
                });

                // Fetch initial unresolved alerts for each room
                const allAlerts = [];
                for (const room of activeRooms) {
                    try {
                        const roomDetails = await api.get(`/api/proctor/room/${room._id}`);
                        if (roomDetails.data.alerts) {
                            allAlerts.push(...roomDetails.data.alerts.map(a => ({
                                id: a._id,
                                message: `${a.candidate?.firstName || 'Student'} flagged: ${a.details}`,
                                type: 'warning',
                                time: new Date(a.timestamp).toLocaleTimeString(),
                                roomId: room._id
                            })));
                        }
                    } catch (e) { console.error("Room alerts fetch failed", e); }
                }
                setNotifications(allAlerts.sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 10));

            } catch (err) {
                console.error("Failed to fetch dashboard data:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();

        // Socket Listeners
        newSocket.on('candidate_flag', (data) => {
            handleNewFlag(data);
        });

        newSocket.on('session_update', (data) => {
            updateRoomData(data);
        });

        return () => newSocket.close();
    }, []);

    const handleNewFlag = (data) => {
        // If it's a real-time flag from socket, it might not have an ID yet
        // In a more robust system, the server would broadcast the created Alert object
        setNotifications(prev => [{
            id: data.alertId || Date.now(),
            message: `${data.studentName} flagged: ${data.reason}`,
            type: 'warning',
            time: new Date().toLocaleTimeString(),
            roomId: data.roomId
        }, ...prev].slice(0, 10));

        // Increment stats locally (server will sync on next poll/refresh)
        setStats(prev => ({ ...prev, flags: prev.flags + 1 }));
    };

    const resolveAlert = async (alertId) => {
        try {
            await api.patch(`/api/proctor/alerts/${alertId}/resolve`);
            setNotifications(prev => prev.filter(n => n.id !== alertId));
            setStats(prev => ({ ...prev, flags: Math.max(0, prev.flags - 1) }));
        } catch (err) {
            console.error("Failed to resolve alert:", err);
        }
    };

    const clearAllAlerts = async () => {
        try {
            // Resolve all alerts for all active rooms shown
            await Promise.all(rooms.map(room => api.post(`/api/proctor/room/${room._id}/resolve-all`)));
            setNotifications([]);
            setStats(prev => ({ ...prev, flags: 0 }));
        } catch (err) {
            console.error("Failed to clear all alerts:", err);
        }
    };

    const updateRoomData = (data) => {
        // Update specific student session in state
        setRooms(prevRooms => prevRooms.map(room => {
            if (room.exams.some(e => e._id === data.examId)) {
                // Update room logic here
            }
            return room;
        }));
    };

    return (
        <div className="p-8 space-y-8 bg-slate-50/50 min-h-screen">
            {/* Real-time Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg" style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}>
                            <Shield size={20} />
                        </div>
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Proctor Dashboard</h1>
                    </div>
                    <p className="text-slate-500 font-medium mt-1 flex items-center gap-2">
                        <Activity size={14} className="text-emerald-500 animate-pulse" />
                        Live Monitoring Active (Room Channels Connected)
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <button
                            className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 transition-all shadow-sm"
                            onMouseEnter={(e) => { e.currentTarget.style.color = brandColor; e.currentTarget.style.borderColor = `${brandColor}44`; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                        >
                            <Bell size={20} />
                            {notifications.length > 0 && (
                                <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white"></span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                    { label: 'Active Students', value: stats.activeStudents, icon: Users, color: brandColor, bg: `${brandColor}10` },
                    { label: 'Unresolved Flags', value: stats.flags, icon: AlertTriangle, color: '#e11d48', bg: '#fff1f2' },
                    { label: 'Assigned Room', value: rooms.length > 0 ? 'Connected' : 'None', icon: Monitor, color: '#2563eb', bg: '#eff6ff' },
                    { label: 'Session Time', value: 'Live', icon: Timer, color: '#d97706', bg: '#fffbeb' }
                ].map((stat, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                        className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-5 group hover:shadow-md transition-all cursor-default"
                    >
                        <div
                            className={`p-4 rounded-2xl group-hover:scale-110 transition-transform`}
                            style={{ backgroundColor: stat.bg, color: stat.color }}
                        >
                            <stat.icon size={24} />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest leading-none">{stat.label}</p>
                            <p className="text-2xl font-black text-slate-900 mt-2">{stat.value}</p>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Active Session Column */}
                <div className="xl:col-span-2 space-y-6">
                    <div className="flex items-center justify-between px-2">
                        <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                            <Monitor size={24} style={{ color: brandColor }} />
                            Assigned Monitoring Room
                        </h2>
                    </div>

                    {loading ? (
                        <div className="h-64 bg-white rounded-[3rem] border border-slate-100 animate-pulse"></div>
                    ) : rooms.length === 0 ? (
                        <div className="bg-white rounded-[3rem] p-16 text-center border border-slate-100 shadow-sm border-dashed">
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Monitor size={32} className="text-slate-200" />
                            </div>
                            <h3 className="text-lg font-black text-slate-800">No room assigned</h3>
                            <p className="text-slate-400 font-medium">Contact your administrator to be assigned to a proctoring room.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6">
                            {rooms.map((room) => (
                                <motion.div
                                    key={room._id}
                                    layout
                                    className="bg-white rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all overflow-hidden relative group p-8"
                                >
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                                        <div className="flex items-center gap-6">
                                            <div className="w-16 h-16 rounded-[2rem] flex items-center justify-center font-black text-2xl shadow-inner" style={{ backgroundColor: `${brandColor}10`, color: brandColor }}>
                                                {room.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h3 className="text-2xl font-black text-slate-800 tracking-tight">{room.name}</h3>
                                                <div className="flex items-center gap-3 mt-1">
                                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{room.exams?.length || 0} Scheduled Exams</p>
                                                    <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                                    <span className="flex items-center gap-1.5 font-bold text-emerald-500 text-xs uppercase tracking-wider">
                                                        <Activity size={12} className="animate-pulse" />
                                                        System Live
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <button
                                                onClick={() => navigate(`/proctor/room/${room._id}`)}
                                                className="flex items-center gap-3 px-8 py-4 text-white rounded-[1.5rem] text-sm font-black transition-all shadow-xl group/btn"
                                                style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}
                                            >
                                                Enter Control Center
                                                <ExternalLink size={16} className="group-hover/btn:translate-x-1 transition-transform" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-8 pt-8 border-t border-slate-50 grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Active Exams</p>
                                            <p className="text-sm font-bold text-slate-700">{room.exams?.length > 0 ? room.exams[0].title : 'No Exams'}</p>
                                        </div>
                                        <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Duration</p>
                                            <p className="text-sm font-bold text-slate-700">{room.exams?.length > 0 ? `${room.exams[0].duration} Minutes` : 'N/A'}</p>
                                        </div>
                                        <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Webcam Required</p>
                                            <p className="text-sm font-bold text-slate-700">{room.exams?.length > 0 && room.exams[0].proctoringSettings?.requireWebcam !== false ? 'Yes' : 'No'}</p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Live Flag Feed */}
                <div className="space-y-6">
                    <h2 className="text-xl font-black text-slate-800 flex items-center gap-3 px-2">
                        <AlertTriangle className="text-rose-500" size={24} />
                        Security Flags
                    </h2>

                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-6 space-y-4">
                        {notifications.length === 0 ? (
                            <div className="py-12 text-center">
                                <CheckCircle2 size={40} className="text-emerald-100 mx-auto mb-4" />
                                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">All clear</p>
                                <p className="text-[10px] text-slate-300 mt-1">No unresolved alerts recorded</p>
                            </div>
                        ) : (
                            <AnimatePresence>
                                {notifications.map(note => (
                                    <motion.div
                                        key={note.id}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex gap-3 relative overflow-hidden group"
                                    >
                                        <div className="p-2 bg-rose-100 text-rose-600 rounded-xl h-fit">
                                            <AlertTriangle size={16} />
                                        </div>
                                        <div className="pr-6">
                                            <p className="text-sm font-bold text-rose-900">{note.message}</p>
                                            <p className="text-[10px] font-bold text-rose-400 mt-1">{note.time}</p>
                                        </div>
                                        <button
                                            onClick={() => resolveAlert(note.id)}
                                            className="absolute top-2 right-2 p-1.5 text-rose-300 hover:text-rose-600 hover:bg-rose-100 rounded-lg transition-all"
                                            title="Mark as Resolved"
                                        >
                                            <CheckCircle2 size={16} />
                                        </button>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        )}

                        {notifications.length > 0 && (
                            <button
                                onClick={clearAllAlerts}
                                className="w-full py-3 bg-slate-50 text-slate-400 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-rose-50 hover:text-rose-600 transition-all mt-4 border border-slate-100"
                            >
                                Clear All Alerts
                            </button>
                        )}
                    </div>

                    <div className="rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group" style={{ backgroundColor: brandColor, boxShadow: `0 20px 25px -5px ${brandColor}33` }}>
                        <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
                        <h3 className="text-lg font-black mb-2">Proctoring Guide</h3>
                        <p className="text-indigo-100 text-sm font-medium leading-relaxed opacity-80">
                            Flags are automatically generated for tab switching, unrecognized faces, or multiple people in frame.
                        </p>
                        <button className="mt-6 flex items-center gap-2 text-white font-bold text-xs uppercase tracking-widest">
                            Learn More
                            <ArrowRight size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ArrowRight = ({ size, className }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
);

export default ProctorDashboard;
