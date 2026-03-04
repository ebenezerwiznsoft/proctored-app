import React, { useState, useEffect, useCallback } from 'react';
import {
    Plus, Search, Edit2, Trash2, Users, Layers,
    Monitor, X, AlertCircle, CheckCircle2, MoreVertical,
    ChevronLeft, ChevronRight, UserCheck, FileText, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 10;

const AdminRoomsPage = () => {
    const { brandColor } = useBranding();
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [filters, setFilters] = useState({ proctorId: '', status: '' });
    const [proctorsList, setProctorsList] = useState([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState(null);
    const [toast, setToast] = useState(null);
    const [reportRoom, setReportRoom] = useState(null);

    const fetchRooms = useCallback(async (pageNum, query, activeFilters) => {
        setLoading(true);
        try {
            const res = await api.get('/api/admin/rooms', {
                params: {
                    page: pageNum,
                    limit: PAGE_SIZE,
                    search: query,
                    proctorId: activeFilters.proctorId,
                    status: activeFilters.status
                }
            });
            setRooms(res.data.data);
            setTotal(res.data.total);
        } catch (err) {
            console.error("Failed to fetch rooms:", err);
            showToast("Failed to load rooms", "error");
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchProctors = useCallback(async () => {
        try {
            const res = await api.get('/api/admin/proctors');
            setProctorsList(res.data.data || []);
        } catch (err) {
            console.error("Failed to fetch proctors:", err);
        }
    }, []);

    useEffect(() => {
        fetchProctors();
    }, [fetchProctors]);

    useEffect(() => {
        fetchRooms(page, search, filters);
    }, [page, search, filters, fetchRooms]);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput);
            setPage(1);
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setPage(1);
    };

    const clearFilters = () => {
        setSearchInput('');
        setSearch('');
        setFilters({ proctorId: '', status: '' });
        setPage(1);
    };

    const hasActiveFilters = search || filters.proctorId || filters.status;

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this room?")) return;
        try {
            await api.delete(`/api/admin/rooms/${id}`);
            showToast("Room deleted successfully");
            fetchRooms(page, search, filters);
        } catch (err) {
            showToast("Failed to delete room", "error");
        }
    };

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500 pb-24">
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Room Management</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Group exams and assign proctors for live monitoring</p>
                </div>
                <button
                    onClick={() => {
                        setEditingRoom(null);
                        setModalOpen(true);
                    }}
                    className="flex items-center gap-2.5 px-6 py-3 text-white rounded-2xl font-bold transition-all shadow-xl group"
                    style={{
                        backgroundColor: brandColor,
                        boxShadow: `0 10px 15px -3px ${brandColor}33`
                    }}
                >
                    <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                    Create Room
                </button>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Total Rooms', value: total, icon: Layers, color: brandColor, bg: `${brandColor}10` },
                    { label: 'Active Sessions', value: rooms.filter(r => r.dynamicStatus === 'LIVE').length, icon: Monitor, color: '#10b981', bg: 'bg-emerald-50' },
                    { label: 'Assigned Proctors', value: new Set(rooms.filter(r => r.proctor && r.dynamicStatus !== 'COMPLETED').map(r => r.proctor._id)).size, icon: UserCheck, color: '#f59e0b', bg: 'bg-amber-50' }
                ].map((stat, i) => (
                    <div key={i} className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center gap-5">
                        <div className={`p-4 rounded-2xl ${i !== 0 ? stat.bg : ''}`} style={{ backgroundColor: i === 0 ? stat.bg : undefined, color: stat.color }}>
                            <stat.icon size={24} />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{stat.label}</p>
                            <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Filter Bar ── */}
            <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-6">
                <div className="flex flex-col lg:flex-row gap-4 items-center">
                    {/* Search Input */}
                    <div className="relative group flex-1 w-full">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} style={{ color: searchInput ? brandColor : undefined }} />
                        <input
                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3 text-sm font-medium outline-none transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                            style={{
                                borderColor: searchInput ? brandColor : '#e2e8f0',
                                boxShadow: searchInput ? `0 0 0 4px ${brandColor}10` : undefined
                            }}
                            placeholder="Find rooms by name..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />
                        {searchInput && (
                            <button onClick={() => setSearchInput('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    {/* Proctor Filter */}
                    <div className="flex items-center gap-3 w-full lg:w-48 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-2">
                        <Users size={16} className="text-slate-400" />
                        <select
                            className="w-full bg-transparent border-none text-xs font-bold text-slate-600 dark:text-slate-300 outline-none appearance-none cursor-pointer"
                            value={filters.proctorId}
                            onChange={(e) => handleFilterChange('proctorId', e.target.value)}
                        >
                            <option value="">All Proctors</option>
                            {proctorsList.map(p => (
                                <option key={p._id} value={p._id}>{p.firstName} {p.lastName}</option>
                            ))}
                        </select>
                    </div>

                    {/* Status Filter */}
                    <div className="flex items-center gap-3 w-full lg:w-48 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-2">
                        <Shield size={16} className="text-slate-400" />
                        <select
                            className="w-full bg-transparent border-none text-xs font-bold text-slate-600 dark:text-slate-300 outline-none appearance-none cursor-pointer"
                            value={filters.status}
                            onChange={(e) => handleFilterChange('status', e.target.value)}
                        >
                            <option value="">All Status</option>
                            <option value="LIVE">Live</option>
                            <option value="SCHEDULED">Scheduled</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="DRAFT">Draft</option>
                            <option value="EMPTY">Empty</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>

                    {hasActiveFilters && (
                        <button
                            onClick={clearFilters}
                            className="flex items-center gap-2 text-xs font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest transition-all px-2"
                        >
                            <X size={14} /> Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Main Content Area */}
            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-slate-700/50">
                                <th className="px-8 py-5 text-left text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-widest">Room Name</th>
                                <th className="px-8 py-5 text-left text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-widest">Proctor</th>
                                <th className="px-8 py-5 text-left text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-widest">Exams</th>
                                <th className="px-8 py-5 text-left text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-widest">Status</th>
                                <th className="px-8 py-5 text-right text-xs font-bold text-slate-400 dark:text-slate-400 uppercase tracking-widest whitespace-nowrap">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                            {loading ? (
                                Array(5).fill(0).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        {Array(5).fill(0).map((_, j) => (
                                            <td key={j} className="px-8 py-6"><div className="h-6 bg-slate-100 rounded-lg w-full"></div></td>
                                        ))}
                                    </tr>
                                ))
                            ) : rooms.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-8 py-12 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-full text-slate-300 dark:text-slate-500">
                                                <Layers size={40} />
                                            </div>
                                            <p className="text-slate-500 dark:text-slate-400 font-bold text-lg">No rooms found</p>
                                            <p className="text-slate-400 dark:text-slate-500 text-sm">Try adjusting your search or create a new room</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                rooms.map((room) => (
                                    <tr key={room._id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-700/40 transition-colors">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold" style={{ backgroundColor: `${brandColor}10`, color: brandColor }}>
                                                    {room.name.charAt(0)}
                                                </div>
                                                <span className="font-bold text-slate-700 dark:text-slate-200">{room.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            {room.proctor ? (
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
                                                        <Users size={14} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{room.proctor.firstName} {room.proctor.lastName}</p>
                                                        <p className="text-xs text-slate-400 dark:text-slate-500">{room.proctor.email}</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-slate-400 italic text-sm">Not assigned</span>
                                            )}
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex -space-x-2">
                                                {room.exams?.slice(0, 3).map((exam, i) => (
                                                    <div key={i} className="w-8 h-8 bg-white border-2 border-slate-50 rounded-lg flex items-center justify-center text-slate-500 shadow-sm" title={exam.title}>
                                                        <Monitor size={12} />
                                                    </div>
                                                ))}
                                                {room.exams?.length > 3 && (
                                                    <div className="w-8 h-8 bg-slate-50 border-2 border-white rounded-lg flex items-center justify-center text-xs font-bold text-slate-500">
                                                        +{room.exams.length - 3}
                                                    </div>
                                                )}
                                                {(!room.exams || room.exams.length === 0) && (
                                                    <span className="text-slate-400 text-sm">Empty</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            {(() => {
                                                const status = room.dynamicStatus || (room.isActive ? 'ACTIVE' : 'INACTIVE');
                                                const styles = {
                                                    LIVE: 'bg-emerald-50 text-emerald-600 border-emerald-100',
                                                    SCHEDULED: 'border-opacity-20',
                                                    DRAFT: 'bg-amber-50 text-amber-600 border-amber-100',
                                                    COMPLETED: 'bg-slate-100 text-slate-500 border-slate-200',
                                                    EMPTY: 'bg-slate-50 text-slate-400 border-slate-100',
                                                    INACTIVE: 'bg-rose-50 text-rose-600 border-rose-100'
                                                };
                                                const dots = {
                                                    LIVE: 'bg-emerald-500 animate-pulse',
                                                    SCHEDULED: 'bg-blue-500',
                                                    DRAFT: 'bg-amber-500',
                                                    COMPLETED: 'bg-slate-400',
                                                    EMPTY: 'bg-slate-300',
                                                    INACTIVE: 'bg-rose-500'
                                                };

                                                const scheduledStyle = status === 'SCHEDULED' ? {
                                                    backgroundColor: `${brandColor}10`,
                                                    color: brandColor,
                                                    borderColor: brandColor
                                                } : {};

                                                const scheduledDotStyle = status === 'SCHEDULED' ? {
                                                    backgroundColor: brandColor
                                                } : {};

                                                return (
                                                    <span
                                                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border flex items-center gap-2 w-fit ${styles[status] || styles.EMPTY}`}
                                                        style={scheduledStyle}
                                                    >
                                                        <div className={`w-1.5 h-1.5 rounded-full ${dots[status] || dots.EMPTY}`} style={scheduledDotStyle}></div>
                                                        {status}
                                                    </span>
                                                );
                                            })()}
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {room.dynamicStatus === 'COMPLETED' ? (
                                                    // Completed rooms: only show the report button
                                                    <button
                                                        onClick={() => setReportRoom(room)}
                                                        className="p-2 text-slate-400 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 hover:text-white rounded-xl transition-all hover:scale-105 hover:shadow-md active:scale-95"
                                                        title="View Session Report"
                                                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = brandColor; }}
                                                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ''; }}
                                                    >
                                                        <FileText size={18} />
                                                    </button>
                                                ) : (
                                                    // Active/scheduled rooms: show edit, delete, and optionally report
                                                    <>
                                                        <button
                                                            onClick={() => {
                                                                setEditingRoom(room);
                                                                setModalOpen(true);
                                                            }}
                                                            className="p-2 text-slate-400 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 hover:text-white rounded-xl transition-all hover:scale-105 hover:shadow-md active:scale-95"
                                                            title="Edit Room"
                                                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = brandColor; }}
                                                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ''; }}
                                                        >
                                                            <Edit2 size={18} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(room._id)}
                                                            className="p-2 bg-slate-50 dark:bg-slate-700/50 text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/40 rounded-xl transition-all hover:scale-105 hover:shadow-md active:scale-95"
                                                            title="Delete Room"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="px-8 py-6 bg-slate-50/50 dark:bg-slate-700/30 border-t border-slate-50 dark:border-slate-700 flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                        Showing {((page - 1) * PAGE_SIZE) + 1} to {Math.min(page * PAGE_SIZE, total)} of {total} rooms
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            disabled={page === 1}
                            onClick={() => setPage(page - 1)}
                            className="p-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-600 dark:text-slate-300 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ borderColor: page !== 1 ? brandColor : undefined, color: page !== 1 ? brandColor : undefined }}
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            disabled={page * PAGE_SIZE >= total}
                            onClick={() => setPage(page + 1)}
                            className="p-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-600 dark:text-slate-300 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ borderColor: page * PAGE_SIZE < total ? brandColor : undefined, color: page * PAGE_SIZE < total ? brandColor : undefined }}
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Room Modal */}
            <AnimatePresence>
                {modalOpen && (
                    <RoomModal
                        room={editingRoom}
                        onClose={() => setModalOpen(false)}
                        onSaved={() => {
                            setModalOpen(false);
                            fetchRooms(page, search, filters);
                            showToast(editingRoom ? "Room updated" : "Room created");
                        }}
                    />
                )}
            </AnimatePresence>

            {/* Room Report Modal */}
            <AnimatePresence>
                {reportRoom && (
                    <RoomReportModal
                        room={reportRoom}
                        onClose={() => setReportRoom(null)}
                    />
                )}
            </AnimatePresence>

            {/* Toast Notifications */}
            <AnimatePresence>
                {toast && (
                    <div className="fixed bottom-8 right-8 z-[100]">
                        <motion.div
                            initial={{ opacity: 0, y: 50, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className={`px-6 py-4 rounded-[2rem] shadow-2xl flex items-center gap-3 border ${toast.type === 'error' ? 'bg-rose-50 border-rose-100 text-rose-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'
                                }`}
                        >
                            {toast.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
                            <span className="font-bold">{toast.message}</span>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

const RoomModal = ({ room, onClose, onSaved }) => {
    const { brandColor } = useBranding();
    const [name, setName] = useState(room?.name || '');
    const [proctorId, setProctorId] = useState(room?.proctor?._id || '');
    const [selectedExams, setSelectedExams] = useState(room?.exams?.map(e => e._id) || []);
    const [proctors, setProctors] = useState([]);
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const [pRes, eRes] = await Promise.all([
                    api.get('/api/admin/proctors', { params: { limit: 100 } }),
                    api.get('/api/admin/exams', { params: { limit: 100 } })
                ]);
                setProctors(pRes.data.data || []);
                setExams(eRes.data.data || []);
            } catch (err) {
                console.error("Failed to load modal data:", err);
            }
        };
        loadInitialData();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Room name is required");

        setLoading(true);
        setError('');
        try {
            const payload = { name: name.trim(), proctorId, examIds: selectedExams };
            if (room) {
                await api.put(`/api/admin/rooms/${room._id}`, payload);
            } else {
                await api.post('/api/admin/rooms', payload);
            }
            onSaved();
        } catch (err) {
            setError(err.response?.data?.message || "Operation failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
                className="bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
            >
                <div className="px-8 py-6 border-b border-slate-50 dark:border-slate-700 flex items-center justify-between bg-white dark:bg-slate-800 sticky top-0 z-10">
                    <div>
                        <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight">{room ? 'Edit Room' : 'Create New Room'}</h2>
                        <p className="text-slate-400 dark:text-slate-500 text-sm font-bold">Configure monitoring group</p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-2xl transition-colors text-slate-400 dark:text-slate-500"><X size={20} /></button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-8 overflow-y-auto">
                    {error && (
                        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm flex items-center gap-3">
                            <AlertCircle size={18} />
                            <span className="font-bold">{error}</span>
                        </div>
                    )}

                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Room Name</label>
                            <input
                                autoFocus
                                type="text"
                                placeholder="e.g. Science Hall A"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-700/50 border-2 border-transparent focus:bg-white dark:focus:bg-slate-700 rounded-2xl transition-all font-bold text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none"
                                style={{ borderColor: name.trim() ? brandColor : 'transparent', boxShadow: name.trim() ? `0 0 0 4px ${brandColor}10` : undefined }}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Assign Proctor</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto p-1">
                                <button
                                    key="unassigned"
                                    type="button"
                                    onClick={() => setProctorId('')}
                                    className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800`}
                                    style={{
                                        borderColor: !proctorId ? brandColor : undefined,
                                        backgroundColor: !proctorId ? `${brandColor}10` : undefined,
                                        color: !proctorId ? brandColor : undefined
                                    }}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs bg-slate-100 text-slate-400`} style={{ backgroundColor: !proctorId ? brandColor : undefined, color: !proctorId ? 'white' : undefined }}>
                                        <X size={14} />
                                    </div>
                                    <div>
                                        <p className="font-bold text-sm leading-none text-slate-400">Not Assigned</p>
                                        <p className="text-[10px] opacity-70 mt-1 truncate">Assign later</p>
                                    </div>
                                </button>
                                {proctors.map((p) => (
                                    <button
                                        key={p._id}
                                        type="button"
                                        onClick={() => setProctorId(p._id)}
                                        className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800`}
                                        style={{
                                            borderColor: proctorId === p._id ? brandColor : undefined,
                                            backgroundColor: proctorId === p._id ? `${brandColor}10` : undefined,
                                            color: proctorId === p._id ? brandColor : undefined
                                        }}
                                    >
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs`} style={{ backgroundColor: proctorId === p._id ? brandColor : undefined, color: proctorId === p._id ? 'white' : undefined }}>
                                            {p.firstName.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-bold text-sm leading-none">{p.firstName}</p>
                                            <p className="text-[10px] opacity-70 mt-1 truncate">{p.email}</p>
                                        </div>
                                    </button>
                                ))}
                                {proctors.length === 0 && (
                                    <div className="col-span-full py-8 text-center bg-slate-50 dark:bg-slate-700/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-600">
                                        <Users size={24} className="mx-auto text-slate-300 dark:text-slate-500 mb-2" />
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">No proctors available</p>
                                        <p className="text-[10px] text-slate-400">Register a proctor in Candidates management</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Select Exams</label>
                            <div className="space-y-2 max-h-56 overflow-y-auto p-1">
                                {(() => {
                                    const now = new Date();
                                    const filteredExams = exams.filter(exam => {
                                        // 1. Always show if it's currently selected in the UI
                                        if (selectedExams.includes(exam._id)) return true;

                                        // 2. Hide if COMPLETED
                                        const isCompleted = exam.startTime && exam.endTime && new Date(exam.endTime) <= now;
                                        if (isCompleted) return false;

                                        // 3. Hide if assigned to ANOTHER room (ignore assignment to the room we're editing)
                                        const assignedToOthers = exam.assignedRooms?.some(r => r._id !== room?._id);
                                        if (assignedToOthers) return false;

                                        // 4. Otherwise show (Draft, Scheduled, Live if not in other rooms)
                                        return true;
                                    });

                                    if (filteredExams.length === 0) {
                                        return (
                                            <div className="py-8 text-center bg-slate-50 dark:bg-slate-700/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-600">
                                                <AlertCircle size={24} className="mx-auto text-slate-300 dark:text-slate-500 mb-2" />
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">No eligible exams found</p>
                                                <p className="text-[10px] text-slate-400 mt-1 px-4">Draft, Scheduled, or Live exams can be assigned.</p>
                                            </div>
                                        );
                                    }

                                    return filteredExams.map((exam) => {
                                        const isDraft = !exam.startTime;
                                        const isLive = exam.startTime && new Date(exam.startTime) <= now && new Date(exam.endTime) >= now;
                                        const isScheduled = exam.startTime && new Date(exam.startTime) > now;
                                        const isSelected = selectedExams.includes(exam._id);

                                        return (
                                            <label
                                                key={exam._id}
                                                className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all cursor-pointer border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800`}
                                                style={{
                                                    borderColor: isSelected ? brandColor : undefined,
                                                    backgroundColor: isSelected ? `${brandColor}05` : undefined
                                                }}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-2 h-2 rounded-full ${!isSelected && 'bg-slate-300 dark:bg-slate-600'}`} style={{ backgroundColor: isSelected ? brandColor : undefined }} />
                                                    <div>
                                                        <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">{exam.title}</p>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${isDraft ? 'bg-amber-100 text-amber-600' :
                                                                isLive ? 'bg-emerald-100 text-emerald-600' :
                                                                    'bg-slate-100 text-slate-600'
                                                                }`}
                                                                style={isScheduled ? { backgroundColor: `${brandColor}10`, color: brandColor } : {}}
                                                            >
                                                                {isDraft ? 'Draft' : isLive ? 'Live' : 'Scheduled'}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                                                {exam.startTime ? new Date(exam.startTime).toLocaleDateString() : 'No date set'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <input
                                                    type="checkbox"
                                                    className="hidden"
                                                    checked={isSelected}
                                                    onChange={(e) => {
                                                        if (e.target.checked) setSelectedExams([...selectedExams, exam._id]);
                                                        else setSelectedExams(selectedExams.filter(id => id !== exam._id));
                                                    }}
                                                />
                                                <div
                                                    className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-600`}
                                                    style={{
                                                        backgroundColor: isSelected ? brandColor : undefined,
                                                        borderColor: isSelected ? brandColor : undefined,
                                                        borderWidth: isSelected ? '0px' : undefined,
                                                        color: 'white'
                                                    }}
                                                >
                                                    {isSelected && <Plus size={14} className="rotate-45" />}
                                                </div>
                                            </label>
                                        );
                                    });
                                })()}
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-4 pt-4 border-t border-slate-50 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-6 py-4 bg-slate-100 dark:bg-slate-700/50 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-2xl font-black transition-all uppercase tracking-widest text-xs"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-[2] px-6 py-4 text-white rounded-2xl font-black transition-all shadow-xl disabled:opacity-50 uppercase tracking-widest text-xs flex items-center justify-center gap-2"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 10px 15px -3px ${brandColor}33`
                            }}
                        >
                            {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                            {room ? 'Save Changes' : 'Create Room'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};

export default AdminRoomsPage;

const RoomReportModal = ({ room, onClose }) => {
    const { brandColor } = useBranding();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const res = await api.get(`/api/admin/rooms/${room._id}/report`);
                setReport(res.data);
            } catch (err) {
                console.error("Failed to fetch room report:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, [room._id]);

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
                className="bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-8 py-6 border-b border-white/10 dark:border-slate-700 flex items-center justify-between bg-slate-900 flex-shrink-0">
                    <div>
                        <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: `${brandColor}aa` }}>Session Report • Final</span>
                        <h2 className="text-xl font-black text-white mt-1">{room.name}</h2>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-2xl transition-colors text-slate-400">
                        <X size={20} />
                    </button>
                </div>

                {loading ? (
                    <div className="flex-1 flex items-center justify-center py-20">
                        <div className="flex flex-col items-center gap-4">
                            <div
                                className="w-10 h-10 border-4 rounded-full animate-spin"
                                style={{ borderColor: `${brandColor}33`, borderTopColor: brandColor }}
                            />
                            <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">Loading report...</p>
                        </div>
                    </div>
                ) : report ? (
                    <div className="overflow-y-auto flex-1">
                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-100 dark:bg-slate-700/50">
                            {[
                                { label: 'Completion Rate', value: `${report.stats.completionRate}%`, color: 'text-emerald-600 dark:text-emerald-400' },
                                { label: 'Total Candidates', value: report.stats.totalCandidates, color: 'text-slate-900 dark:text-slate-100' },
                                { label: 'Flagged Sessions', value: report.stats.totalFlagged, color: 'text-amber-500 dark:text-amber-400' },
                                { label: 'High-Risk Alerts', value: report.stats.highSeverityAlerts, color: 'text-rose-500 dark:text-rose-400' },
                            ].map((stat, i) => (
                                <div key={i} className="bg-white dark:bg-slate-800 p-6">
                                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">{stat.label}</p>
                                    <p className={`text-3xl font-black ${typeof stat.color === 'string' && stat.color.includes('dark:') ? stat.color : ''}`} style={{ color: i === 1 ? undefined : (stat.color === 'text-slate-900' || stat.color === 'text-slate-900 dark:text-slate-100' ? brandColor : undefined) }}>{stat.value}</p>
                                </div>
                            ))}
                        </div>

                        {/* Candidate List */}
                        <div className="p-8">
                            <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-5 flex items-center gap-2">
                                <FileText size={14} />
                                Candidate Final Status
                            </h3>
                            <div className="space-y-2">
                                {report.candidates?.length > 0 ? report.candidates.map(reg => (
                                    <div key={reg._id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/30 rounded-2xl hover:bg-white dark:hover:bg-slate-700/80 hover:shadow-md transition-all border border-transparent hover:border-slate-100 dark:hover:border-slate-600">
                                        <div className="flex items-center gap-4">
                                            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black" style={{ backgroundColor: `${brandColor}15`, color: brandColor }}>
                                                {(reg.candidate?.firstName?.charAt(0) || '') + (reg.candidate?.lastName?.charAt(0) || '')}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{reg.candidate?.firstName} {reg.candidate?.lastName}</p>
                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">{reg.exam?.title}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {reg.isFlagged && (
                                                <span className="px-2 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-500 dark:text-amber-400 rounded-lg text-[10px] font-black uppercase tracking-wide">Flagged</span>
                                            )}
                                            <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest ${reg.status === 'COMPLETED' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                                                : reg.status === 'CANCELLED' ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400'
                                                    : 'bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-300'
                                                }`}>
                                                {reg.status}
                                            </span>
                                        </div>
                                    </div>
                                )) : (
                                    <p className="text-center text-slate-400 py-8 font-medium">No candidates found for this session.</p>
                                )}
                            </div>
                        </div>

                        {/* Alerts */}
                        {report.alerts?.filter(a => ['HIGH', 'CRITICAL'].includes(a.severity)).length > 0 && (
                            <div className="px-8 pb-8">
                                <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-5 flex items-center gap-2">
                                    <Shield size={14} />
                                    High-Priority Alerts
                                </h3>
                                <div className="space-y-2">
                                    {report.alerts.filter(a => ['HIGH', 'CRITICAL'].includes(a.severity)).slice(0, 10).map(alert => (
                                        <div key={alert._id} className="flex items-start gap-4 p-4 bg-rose-50/50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-2xl">
                                            <div className="p-2 bg-rose-100 dark:bg-rose-900/40 text-rose-500 dark:text-rose-400 rounded-xl flex-shrink-0">
                                                <AlertCircle size={14} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-black text-slate-800 dark:text-slate-200">{alert.candidate?.firstName} {alert.candidate?.lastName}</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{alert.details}</p>
                                            </div>
                                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 flex-shrink-0">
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
