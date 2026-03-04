import React, { useState, useEffect, useCallback } from 'react';
import {
    History, User, Activity, Globe, Monitor,
    Calendar, Eye, X, ChevronLeft, ChevronRight,
    Filter, Search, Info, Shield, UserCheck, BookOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 15;

// ── Action badge styles ───────────────────────────────────────────────────────
const actionStyle = (action, brandColor) => {
    switch (action) {
        case 'CREATE': return { bg: '#f0fdf4', text: '#16a34a', border: '#dcfce7' };
        case 'DELETE': return { bg: '#fff1f2', text: '#e11d48', border: '#ffe4e6' };
        case 'UPDATE': return { bg: '#fffbeb', text: '#d97706', border: '#fef3c7' };
        case 'LOGIN': return { bg: '#eff6ff', text: '#2563eb', border: '#dbeafe' };
        case 'LOGOUT': return { bg: '#f5f3ff', text: '#7c3aed', border: '#ede9fe' };
        case 'BULK_IMPORT': return { bg: '#f0f9ff', text: '#0284c7', border: '#e0f2fe' };
        default: return { bg: `${brandColor}10`, text: brandColor, border: `${brandColor}20` };
    }
};

const roleBadge = (role) => {
    switch (role) {
        case 'ADMIN': return { label: 'Admin', icon: Shield, cls: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-300' };
        case 'PROCTOR': return { label: 'Proctor', icon: UserCheck, cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300' };
        case 'CANDIDATE': return { label: 'Candidate', icon: BookOpen, cls: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-300' };
        default: return { label: role, icon: User, cls: 'bg-slate-50 text-slate-600 dark:bg-slate-700 dark:text-slate-300' };
    }
};

// ── Details Drawer ────────────────────────────────────────────────────────────
const DetailsModal = ({ log, onClose }) => {
    const { brandColor } = useBranding();
    const style = actionStyle(log.action, brandColor);
    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
            <motion.div
                className="relative w-full max-w-2xl bg-white dark:bg-slate-800 rounded-[2rem] shadow-2xl overflow-hidden"
                initial={{ opacity: 0, scale: 0.93, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.93, y: 20 }}
                transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                onClick={e => e.stopPropagation()}
            >
                <div className="h-1.5 w-full" style={{ backgroundColor: brandColor }} />

                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl" style={{ backgroundColor: `${brandColor}15` }}>
                            <Info className="w-5 h-5" style={{ color: brandColor }} />
                        </div>
                        <div>
                            <h2 className="text-base font-black text-slate-800 dark:text-slate-100">Log Details</h2>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">
                                {new Date(log.createdAt).toLocaleString()}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-slate-400 transition-all">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-4 space-y-1">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</p>
                            <span
                                className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wider border"
                                style={{ backgroundColor: style.bg, color: style.text, borderColor: style.border }}
                            >
                                {log.action}
                            </span>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-4 space-y-1">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target</p>
                            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{log.targetType}</p>
                            <p className="text-[10px] font-mono text-slate-400">ID: {String(log.targetId).slice(-8)}</p>
                        </div>
                    </div>

                    {log.performedBy && (() => {
                        const rb = roleBadge(log.performedBy.role);
                        const RoleIcon = rb.icon;
                        return (
                            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-4">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Performed By</p>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-xs shrink-0" style={{ backgroundColor: brandColor }}>
                                        {log.performedBy.firstName?.[0]}{log.performedBy.lastName?.[0]}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{log.performedBy.firstName} {log.performedBy.lastName}</p>
                                        <p className="text-[10px] text-slate-400 font-medium">{log.performedBy.email}</p>
                                    </div>
                                    <span className={`ml-auto px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-tight flex items-center gap-1.5 ${rb.cls}`}>
                                        <RoleIcon size={10} /> {rb.label}
                                    </span>
                                </div>
                            </div>
                        );
                    })()}

                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Raw Details</p>
                        <div className="bg-slate-900 rounded-2xl p-4 overflow-x-auto">
                            <pre className="text-xs text-blue-300 font-mono whitespace-pre-wrap">{JSON.stringify(log.details, null, 2)}</pre>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-3">
                            <Globe size={14} className="text-slate-400 shrink-0" />
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">IP Address</p>
                                <p className="text-xs text-slate-700 dark:text-slate-200 font-medium">{log.ipAddress || 'Unknown'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-3 min-w-0">
                            <Monitor size={14} className="text-slate-400 shrink-0" />
                            <div className="min-w-0">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">User Agent</p>
                                <p className="text-xs text-slate-700 dark:text-slate-200 font-medium truncate">{log.userAgent || 'Unknown'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-5 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 text-sm font-bold text-white rounded-xl transition-all shadow-lg hover:brightness-110"
                        style={{ backgroundColor: brandColor, boxShadow: `0 8px 15px -3px ${brandColor}33` }}
                    >
                        Close
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const SuperUserAuditLogsPage = () => {
    const { brandColor } = useBranding();
    const [logs, setLogs] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [actionFilter, setActionFilter] = useState('');
    const [targetFilter, setTargetFilter] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [selectedLog, setSelectedLog] = useState(null);

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/superuser/audit-logs', {
                params: {
                    page: currentPage,
                    limit: PAGE_SIZE,
                    action: actionFilter || undefined,
                    targetType: targetFilter || undefined,
                    search: search || undefined,
                }
            });
            setLogs(res.data.data);
            setTotal(res.data.total);
            setTotalPages(res.data.totalPages);
        } catch (err) {
            console.error('Failed to fetch audit logs:', err);
        } finally {
            setLoading(false);
        }
    }, [currentPage, actionFilter, targetFilter, search]);

    useEffect(() => { fetchLogs(); }, [fetchLogs]);

    const reset = () => {
        setActionFilter(''); setTargetFilter('');
        setSearchInput(''); setSearch('');
        setCurrentPage(1);
    };

    const hasFilters = actionFilter || targetFilter || search;

    return (
        <div className="min-h-screen bg-transparent p-4 lg:p-8 font-sans">

            <AnimatePresence>
                {selectedLog && <DetailsModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
            </AnimatePresence>

            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-2xl shadow-lg text-white" style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}>
                            <History size={24} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Audit Logs</h1>
                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-0.5">Global system activity across all administrators and users</p>
                        </div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-3 flex items-center gap-3 shadow-sm">
                        <Activity size={16} className="text-slate-400" />
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Events</p>
                            <p className="text-lg font-black text-slate-800 dark:text-slate-100">{total}</p>
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 rounded-[2rem] p-5 shadow-sm">
                    <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
                        <div className="flex items-center gap-2 text-slate-500 shrink-0">
                            <Filter size={15} />
                            <span className="text-xs font-black uppercase tracking-widest">Filters</span>
                        </div>
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                            {/* Search */}
                            <div className="relative">
                                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl pl-9 pr-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 transition-all"
                                    placeholder="Search by user..."
                                    value={searchInput}
                                    onChange={e => setSearchInput(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') { setSearch(searchInput); setCurrentPage(1); } }}
                                    style={{ borderColor: searchInput ? brandColor : undefined, boxShadow: searchInput ? `0 0 0 4px ${brandColor}10` : undefined }}
                                />
                            </div>
                            {/* Action filter */}
                            <select
                                value={actionFilter}
                                onChange={e => { setActionFilter(e.target.value); setCurrentPage(1); }}
                                className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 outline-none cursor-pointer transition-all"
                                style={{ borderColor: actionFilter ? brandColor : undefined }}
                            >
                                <option value="">All Actions</option>
                                <option value="CREATE">Create</option>
                                <option value="UPDATE">Update</option>
                                <option value="DELETE">Delete</option>
                                <option value="LOGIN">Login</option>
                                <option value="LOGOUT">Logout</option>
                                <option value="BULK_IMPORT">Bulk Import</option>
                                <option value="ENROLL">Enroll</option>
                                <option value="UNENROLL">Unenroll</option>
                            </select>
                            {/* Target type filter */}
                            <select
                                value={targetFilter}
                                onChange={e => { setTargetFilter(e.target.value); setCurrentPage(1); }}
                                className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 outline-none cursor-pointer transition-all"
                                style={{ borderColor: targetFilter ? brandColor : undefined }}
                            >
                                <option value="">All Targets</option>
                                <option value="Course">Course</option>
                                <option value="Exam">Exam</option>
                                <option value="User">User</option>
                                <option value="Question">Question</option>
                                <option value="Registration">Registration</option>
                                <option value="Room">Room</option>
                            </select>
                        </div>
                        {hasFilters && (
                            <button onClick={reset} className="text-xs font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest whitespace-nowrap px-3 py-2 bg-rose-50 rounded-xl transition-all">
                                ✕ Reset
                            </button>
                        )}
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 rounded-[2rem] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50/70 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    <th className="px-6 py-5">Timestamp</th>
                                    <th className="px-6 py-5">Action</th>
                                    <th className="px-6 py-5">Performed By</th>
                                    <th className="px-6 py-5">Target</th>
                                    <th className="px-6 py-5 text-center">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                                {loading ? (
                                    <tr><td colSpan="5" className="py-20 text-center">
                                        <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl font-black text-sm animate-pulse" style={{ backgroundColor: `${brandColor}10`, color: brandColor }}>
                                            <Activity className="animate-spin" size={16} /> Loading events...
                                        </div>
                                    </td></tr>
                                ) : logs.length === 0 ? (
                                    <tr><td colSpan="5" className="py-20 text-center">
                                        <History size={36} className="mx-auto text-slate-200 dark:text-slate-700 mb-3" />
                                        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No audit events found.</p>
                                    </td></tr>
                                ) : logs.map((log, i) => {
                                    const s = actionStyle(log.action, brandColor);
                                    const rb = roleBadge(log.performedBy?.role);
                                    const RoleIcon = rb.icon;
                                    return (
                                        <motion.tr
                                            key={log._id}
                                            initial={{ opacity: 0, y: 4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.015 }}
                                            className="group hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                                                    {new Date(log.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </p>
                                                <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 font-medium">
                                                    <Calendar size={10} /> {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="px-2.5 py-1 rounded-xl text-[10px] font-black tracking-wider inline-block border" style={{ backgroundColor: s.bg, color: s.text, borderColor: s.border }}>
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {log.performedBy ? (
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-xs shrink-0" style={{ backgroundColor: brandColor }}>
                                                            {log.performedBy.firstName?.[0]}{log.performedBy.lastName?.[0]}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{log.performedBy.firstName} {log.performedBy.lastName}</p>
                                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tight flex items-center gap-1 ${rb.cls}`}>
                                                                    <RoleIcon size={8} /> {rb.label}
                                                                </span>
                                                                <span className="text-[10px] text-slate-400">{log.performedBy.email}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400 italic">Unknown</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{log.targetType}</p>
                                                <p className="text-[10px] font-mono text-slate-400">ID: {String(log.targetId).slice(-8)}</p>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <button
                                                    onClick={() => setSelectedLog(log)}
                                                    className="p-2 rounded-xl text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all hover:text-blue-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                                    title="View Details"
                                                >
                                                    <Eye size={17} />
                                                </button>
                                            </td>
                                        </motion.tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {!loading && totalPages > 1 && (
                        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 flex items-center justify-between">
                            <p className="text-xs text-slate-400 font-medium">
                                Showing <span className="font-black text-slate-700 dark:text-slate-200">{(currentPage - 1) * PAGE_SIZE + 1}</span> –{' '}
                                <span className="font-black text-slate-700 dark:text-slate-200">{Math.min(currentPage * PAGE_SIZE, total)}</span> of{' '}
                                <span className="font-black text-slate-700 dark:text-slate-200">{total}</span> events
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40 transition-all shadow-sm"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                                        const page = totalPages <= 7 ? i + 1 : Math.max(1, currentPage - 3) + i;
                                        if (page > totalPages) return null;
                                        return (
                                            <button
                                                key={page}
                                                onClick={() => setCurrentPage(page)}
                                                className={`w-8 h-8 rounded-xl text-xs font-black transition-all ${page === currentPage ? 'text-white shadow-md' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                                style={page === currentPage ? { backgroundColor: brandColor } : {}}
                                            >
                                                {page}
                                            </button>
                                        );
                                    })}
                                </div>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40 transition-all shadow-sm"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SuperUserAuditLogsPage;
