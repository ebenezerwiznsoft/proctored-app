import React, { useState, useEffect } from 'react';
import {
    History, Monitor, FileText, ChevronRight,
    Calendar, Clock, Shield, AlertTriangle, CheckCircle2,
    Search, Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const ProctorSessionHistory = () => {
    const { brandColor } = useBranding();
    const navigate = useNavigate();
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [report, setReport] = useState(null);
    const [reportLoading, setReportLoading] = useState(false);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await api.get('/api/proctor/my-rooms/completed');
                setRooms(res.data.data);
            } catch (err) {
                console.error('Failed to fetch session history:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, []);

    const openReport = async (room) => {
        setSelectedRoom(room);
        setReportLoading(true);
        try {
            // Re-use the proctor getRoomDetails endpoint which returns analytics
            const res = await api.get(`/api/proctor/room/${room._id}`);
            setReport(res.data);
        } catch (err) {
            console.error('Failed to fetch room report:', err);
        } finally {
            setReportLoading(false);
        }
    };

    const filteredRooms = rooms.filter(r =>
        r.name.toLowerCase().includes(search.toLowerCase())
    );

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        return new Date(dateStr).toLocaleDateString([], {
            day: '2-digit', month: 'short', year: 'numeric'
        });
    };

    const formatTime = (dateStr) => {
        if (!dateStr) return '';
        return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="p-8 space-y-8 bg-slate-50/50 dark:bg-slate-900 min-h-screen">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg" style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}>
                            <History size={20} />
                        </div>
                        <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Session History</h1>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 font-medium">All proctoring sessions you have completed</p>
                </div>

                <div className="relative w-full md:w-72">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                        type="text"
                        placeholder="Search rooms..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl font-medium text-slate-600 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none transition-all text-sm"
                        style={{ borderColor: search ? brandColor : undefined, boxShadow: search ? `0 0 0 4px ${brandColor}10` : undefined }}
                    />
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'Total Sessions', value: rooms.length, icon: Monitor, color: brandColor, bg: `${brandColor}10` },
                    { label: 'Exams Covered', value: rooms.reduce((a, r) => a + (r.exams?.length || 0), 0), icon: FileText, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
                    {
                        label: 'This Month', value: rooms.filter(r => {
                            const lastExam = r.exams?.slice(-1)[0];
                            if (!lastExam?.endTime) return false;
                            const d = new Date(lastExam.endTime);
                            const now = new Date();
                            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                        }).length, icon: Calendar, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20'
                    },
                    { label: 'Status', value: 'Completed', icon: CheckCircle2, color: 'text-slate-600 dark:text-slate-200', bg: 'bg-slate-100 dark:bg-slate-700/60' },
                ].map((stat, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.07 }}
                        className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center gap-4"
                    >
                        <div
                            className={`p-3 rounded-2xl ${i !== 0 ? `${stat.bg} ${stat.color}` : ""}`}
                            style={i === 0 ? { backgroundColor: stat.bg, color: stat.color } : {}}
                        >
                            <stat.icon size={20} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
                            <p className="text-xl font-black text-slate-900 dark:text-slate-100 mt-0.5">{stat.value}</p>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="px-8 py-5 border-b border-slate-50 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60">
                    <h2 className="text-sm font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest">
                        Completed Rooms · {filteredRooms.length} session{filteredRooms.length !== 1 ? 's' : ''}
                    </h2>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-slate-800/60">
                                <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Room</th>
                                <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Exams</th>
                                <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Exam Date</th>
                                <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Duration</th>
                                <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                <th className="px-8 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                            {loading ? (
                                Array(4).fill(0).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        {Array(6).fill(0).map((_, j) => (
                                            <td key={j} className="px-8 py-5">
                                                <div className="h-5 bg-slate-100 dark:bg-slate-700 rounded-lg w-full" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : filteredRooms.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-8 py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center">
                                                <History size={36} className="text-slate-200 dark:text-slate-600" />
                                            </div>
                                            <p className="text-slate-500 dark:text-slate-300 font-bold text-lg">No completed sessions yet</p>
                                            <p className="text-slate-400 dark:text-slate-400 text-sm">Rooms will appear here once all their exams finish.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredRooms.map((room, idx) => {
                                    const lastExam = room.exams?.slice(-1)[0];
                                    const firstExam = room.exams?.[0];
                                    let durationLabel = '—';
                                    if (firstExam?.startTime && lastExam?.endTime) {
                                        const mins = Math.round(
                                            (new Date(lastExam.endTime) - new Date(firstExam.startTime)) / 60000
                                        );
                                        if (mins < 60) durationLabel = `${mins}m`;
                                        else durationLabel = `${Math.floor(mins / 60)}h ${mins % 60}m`;
                                    }

                                    return (
                                        <motion.tr
                                            key={room._id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: idx * 0.04 }}
                                            className="group hover:bg-slate-50/50 dark:hover:bg-slate-700/40 transition-all"
                                        >
                                            {/* Room Name */}
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 text-white rounded-xl flex items-center justify-center font-black text-sm shadow-sm" style={{ backgroundColor: brandColor }}>
                                                        {room.name.charAt(0)}
                                                    </div>
                                                    <span className="font-bold text-slate-800 dark:text-slate-100">{room.name}</span>
                                                </div>
                                            </td>

                                            {/* Exams count with titles */}
                                            <td className="px-8 py-5">
                                                <div>
                                                    <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">{room.exams?.length || 0} exam{(room.exams?.length || 0) !== 1 ? 's' : ''}</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[160px]">
                                                        {room.exams?.map(e => e.title).join(', ') || '—'}
                                                    </p>
                                                </div>
                                            </td>

                                            {/* Date */}
                                            <td className="px-8 py-5">
                                                <div>
                                                    <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">{formatDate(lastExam?.endTime)}</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5">{formatTime(lastExam?.endTime)}</p>
                                                </div>
                                            </td>

                                            {/* Duration */}
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-2 text-slate-600">
                                                    <Clock size={14} className="text-slate-400" />
                                                    <span className="font-bold text-sm">{durationLabel}</span>
                                                </div>
                                            </td>

                                            {/* Status badge */}
                                            <td className="px-8 py-5">
                                                <span className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-slate-100 dark:bg-slate-700/60 text-slate-500 dark:text-slate-200 border border-slate-200 dark:border-slate-600 flex items-center gap-1.5 w-fit">
                                                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                                                    Completed
                                                </span>
                                            </td>

                                            {/* Action */}
                                            <td className="px-8 py-5 text-right">
                                                <button
                                                    onClick={() => openReport(room)}
                                                    className="flex items-center gap-2 px-5 py-2.5 text-white rounded-[1rem] text-xs font-black transition-all shadow-sm group/btn ml-auto"
                                                    style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}
                                                >
                                                    <FileText size={14} />
                                                    View Summary
                                                    <ChevronRight size={14} className="group-hover/btn:translate-x-0.5 transition-transform" />
                                                </button>
                                            </td>
                                        </motion.tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Report Modal */}
            <AnimatePresence>
                {selectedRoom && (
                    <SessionReportModal
                        room={selectedRoom}
                        report={report}
                        loading={reportLoading}
                        onClose={() => { setSelectedRoom(null); setReport(null); }}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

// ─── Session Report Modal ─────────────────────────────────────────────────────
const SessionReportModal = ({ room, report, loading, onClose }) => {
    const { brandColor } = useBranding();
    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.95, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 24 }}
                className="bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-8 py-6 flex items-start justify-between flex-shrink-0" style={{ backgroundColor: brandColor }}>
                    <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/70">Session Report • Completed</span>
                        <h2 className="text-xl font-black text-white mt-1">{room.name}</h2>
                        <p className="text-slate-400 text-sm mt-1">
                            {room.exams?.length || 0} exam{(room.exams?.length || 0) !== 1 ? 's' : ''} · {room.exams?.map(e => e.title).join(' · ') || '—'}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-2xl transition-colors text-slate-400 flex-shrink-0">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {loading ? (
                    <div className="flex-1 flex items-center justify-center py-24">
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-10 h-10 border-4 border-slate-100 dark:border-slate-700 rounded-full animate-spin" style={{ borderTopColor: brandColor }} />
                            <p className="text-slate-400 dark:text-slate-400 text-sm font-bold uppercase tracking-widest">Loading report…</p>
                        </div>
                    </div>
                ) : report ? (
                    <div className="overflow-y-auto flex-1">
                        {/* Stats row */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-100 dark:bg-slate-700">
                            {[
                                { label: 'Completion Rate', value: `${report.stats?.completionRate ?? 0}%`, color: 'text-emerald-600' },
                                { label: 'Total Candidates', value: report.stats?.totalCandidates ?? 0, color: 'text-slate-900' },
                                { label: 'Flagged Sessions', value: report.stats?.totalFlagged ?? 0, color: 'text-amber-500' },
                                { label: 'High-Risk Alerts', value: report.stats?.highSeverityAlerts ?? 0, color: 'text-rose-500' },
                            ].map((s, i) => (
                                <div key={i} className="bg-white dark:bg-slate-800 p-6">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{s.label}</p>
                                    <p className={`text-3xl font-black ${s.color} ${s.color === 'text-slate-900' ? 'dark:text-slate-100' : ''}`}>{s.value}</p>
                                </div>
                            ))}
                        </div>

                        {/* Candidate list */}
                        <div className="p-8">
                            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-5 flex items-center gap-2">
                                <Users size={14} /> Candidate Final Status
                            </h3>
                            <div className="space-y-2">
                                {report.candidates?.length > 0 ? report.candidates.map(reg => (
                                    <div key={reg._id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl hover:bg-white dark:hover:bg-slate-800 hover:shadow-md transition-all border border-transparent hover:border-slate-100 dark:hover:border-slate-700">
                                        <div className="flex items-center gap-4">
                                            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black" style={{ backgroundColor: `${brandColor}15`, color: brandColor }}>
                                                {(reg.candidate?.firstName?.charAt(0) || '') + (reg.candidate?.lastName?.charAt(0) || '')}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{reg.candidate?.firstName} {reg.candidate?.lastName}</p>
                                                <p className="text-[10px] text-slate-400 dark:text-slate-500">{reg.exam?.title}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {reg.isFlagged && (
                                                <span className="px-2 py-1 bg-amber-50 dark:bg-amber-900/25 text-amber-500 dark:text-amber-400 rounded-lg text-[10px] font-black uppercase tracking-wide flex items-center gap-1">
                                                    <AlertTriangle size={10} /> Flagged
                                                </span>
                                            )}
                                            <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest ${reg.status === 'COMPLETED' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                                                : reg.status === 'CANCELLED' ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-500 dark:text-rose-400'
                                                    : 'bg-slate-200 dark:bg-slate-700/60 text-slate-500 dark:text-slate-200'
                                                }`}>
                                                {reg.status}
                                            </span>
                                        </div>
                                    </div>
                                )) : (
                                    <p className="text-center text-slate-400 dark:text-slate-400 py-8 font-medium">No candidates found.</p>
                                )}
                            </div>
                        </div>

                        {/* Alerts */}
                        {report.alerts?.length > 0 && (
                            <div className="px-8 pb-8">
                                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-5 flex items-center gap-2">
                                    <Shield size={14} /> Security Alerts
                                </h3>
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                    {report.alerts.slice(0, 20).map(alert => (
                                        <div key={alert._id} className="flex items-start gap-4 p-4 bg-rose-50/50 dark:bg-rose-900/15 border border-rose-100 dark:border-rose-900/30 rounded-2xl">
                                            <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400 rounded-xl flex-shrink-0">
                                                <AlertTriangle size={12} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-black text-slate-800 dark:text-slate-100">{alert.candidate?.firstName} {alert.candidate?.lastName}</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{alert.details}</p>
                                            </div>
                                            <span className="text-[10px] font-bold text-slate-400 flex-shrink-0">
                                                {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center py-20">
                        <p className="text-slate-400 font-medium">Failed to load report data.</p>
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
};

export default ProctorSessionHistory;
