import React, { useState, useEffect, useCallback } from 'react';
import {
    History, User, Activity, Globe, Monitor,
    Calendar, Eye, X, ChevronLeft, ChevronRight,
    Filter, Search, Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 10;

// ── Details Modal ────────────────────────────────────────────────────────────
const DetailsModal = ({ log, onClose }) => {
    const { brandColor } = useBranding();
    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <motion.div
                className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden"
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="h-1.5 w-full" style={{ backgroundColor: brandColor }} />

                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${brandColor}15` }}>
                            <Info className="w-4 h-4" style={{ color: brandColor }} />
                        </div>
                        <h2 className="text-base font-semibold text-slate-800">Log Details</h2>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-all">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 max-h-[70vh] overflow-y-auto bg-slate-50/50">
                    <div className="grid grid-cols-2 gap-6 mb-6">
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Action</p>
                            <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                                    style={log.action === 'CREATE' ? { backgroundColor: '#ecfdf5', color: '#047857' } :
                                        log.action === 'DELETE' ? { backgroundColor: '#fff1f2', color: '#be123c' } :
                                            { backgroundColor: `${brandColor}15`, color: brandColor }
                                    }>
                                    {log.action}
                                </span>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Target</p>
                            <p className="text-sm font-medium text-slate-700">{log.targetType} ({log.targetId})</p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Raw Details</p>
                        <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto shadow-inner">
                            <pre className="text-xs text-blue-300 font-mono">
                                {JSON.stringify(log.details, null, 2)}
                            </pre>
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-4">
                        <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-center gap-3">
                            <Globe size={14} className="text-slate-400" />
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">IP Address</p>
                                <p className="text-xs text-slate-600">{log.ipAddress || 'Unknown'}</p>
                            </div>
                        </div>
                        <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-center gap-3">
                            <Monitor size={14} className="text-slate-400" />
                            <div className="min-w-0">
                                <p className="text-[10px] text-slate-400 font-bold uppercase">User Agent</p>
                                <p className="text-xs text-slate-600 truncate">{log.userAgent || 'Unknown'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-slate-100 bg-white flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 text-sm font-semibold text-white rounded-xl transition-all shadow-lg"
                        style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}
                    >
                        Close
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const AdminAuditLogsPage = () => {
    const { brandColor } = useBranding();
    const [logs, setLogs] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    // Filters
    const [actionFilter, setActionFilter] = useState('');
    const [targetFilter, setTargetFilter] = useState('');
    const [selectedLog, setSelectedLog] = useState(null);

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/admin/audit-logs', {
                params: {
                    page: currentPage,
                    limit: PAGE_SIZE,
                    action: actionFilter || undefined,
                    targetType: targetFilter || undefined
                }
            });
            setLogs(res.data.data);
            setTotal(res.data.total);
            setTotalPages(res.data.totalPages);
        } catch (err) {
            console.error("Failed to fetch logs:", err);
        } finally {
            setLoading(false);
        }
    }, [currentPage, actionFilter, targetFilter]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    return (
        <div className="min-h-screen bg-transparent p-1 font-sans">

            <AnimatePresence>
                {selectedLog && <DetailsModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
            </AnimatePresence>

            <div className="max-w-6xl mx-auto space-y-6">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg shadow-lg" style={{ backgroundColor: brandColor }}>
                                <History className="text-white w-5 h-5" />
                            </div>
                            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Audit Logs</h1>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm ml-11">Monitor administrative actions and security events</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2 flex items-center gap-3 shadow-sm">
                            <span className="text-slate-400"><Activity size={16} /></span>
                            <div className="text-right">
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-tight">Total Events</p>
                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{total}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters Card */}
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex flex-wrap items-center gap-4"
                >
                    <div className="flex items-center gap-2 text-slate-500 mr-2">
                        <Filter size={16} />
                        <span className="text-sm font-semibold">Filters</span>
                    </div>

                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <select
                            value={actionFilter}
                            onChange={(e) => { setActionFilter(e.target.value); setCurrentPage(1); }}
                            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none transition-all font-medium text-slate-700"
                            style={{ borderColor: actionFilter ? brandColor : undefined, boxShadow: actionFilter ? `0 0 0 4px ${brandColor}10` : undefined }}
                        >
                            <option value="">All Actions</option>
                            <option value="CREATE">Create</option>
                            <option value="UPDATE">Update</option>
                            <option value="DELETE">Delete</option>
                            <option value="LOGIN">Login</option>
                        </select>

                        <select
                            value={targetFilter}
                            onChange={(e) => { setTargetFilter(e.target.value); setCurrentPage(1); }}
                            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none transition-all font-medium text-slate-700"
                            style={{ borderColor: targetFilter ? brandColor : undefined, boxShadow: targetFilter ? `0 0 0 4px ${brandColor}10` : undefined }}
                        >
                            <option value="">All Target Types</option>
                            <option value="Course">Course</option>
                            <option value="Examination">Examination</option>
                            <option value="User">User</option>
                        </select>
                    </div>

                    {(actionFilter || targetFilter) && (
                        <button
                            onClick={() => { setActionFilter(''); setTargetFilter(''); setCurrentPage(1); }}
                            className="text-xs font-bold text-red-500 hover:text-red-600 px-3 py-1 bg-red-50 rounded-lg transition-all"
                        >
                            Reset
                        </button>
                    )}
                </motion.div>

                {/* Results Table */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm overflow-hidden"
                >
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-slate-700/50 text-slate-400 dark:text-slate-400 text-[10px] uppercase font-bold tracking-widest border-b border-slate-100 dark:border-slate-700">
                                    <th className="px-6 py-4">Timestamp</th>
                                    <th className="px-6 py-4">Action</th>
                                    <th className="px-6 py-4">Performed By</th>
                                    <th className="px-6 py-4">Target</th>
                                    <th className="px-6 py-4 text-center">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100/60 dark:divide-slate-700">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="py-20 text-center">
                                            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl font-semibold text-sm animate-pulse" style={{ backgroundColor: `${brandColor}10`, color: brandColor }}>
                                                <Activity className="animate-spin" size={16} /> Loading events...
                                            </div>
                                        </td>
                                    </tr>
                                ) : logs.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-20 text-center">
                                            <p className="text-slate-400 text-sm italic">No audit logs found for the current selection.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    logs.map((log) => (
                                        <tr key={log._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/40 transition-all duration-200 group">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                                                        {new Date(log.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 font-medium">
                                                        <Calendar size={10} /> {new Date(log.createdAt).toLocaleTimeString()}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider inline-block border"
                                                    style={log.action === 'CREATE' ? { backgroundColor: '#f0fdf4', color: '#16a34a', borderColor: '#dcfce7' } :
                                                        log.action === 'DELETE' ? { backgroundColor: '#fff1f2', color: '#e11d48', borderColor: '#ffe4e6' } :
                                                            log.action === 'UPDATE' ? { backgroundColor: '#fffbeb', color: '#d97706', borderColor: '#fef3c7' } :
                                                                { backgroundColor: `${brandColor}10`, color: brandColor, borderColor: `${brandColor}20` }
                                                    }>
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 transition-colors group-hover:bg-white group-hover:shadow-sm" style={{ color: brandColor }}>
                                                        <User size={14} />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                            {log.performedBy?.firstName} {log.performedBy?.lastName}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">{log.performedBy?.email}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{log.targetType}</span>
                                                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">ID: {log.targetId.slice(-8)}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <button
                                                    onClick={() => setSelectedLog(log)}
                                                    className="p-2 rounded-xl text-slate-400 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                                                    style={{ hover: { color: brandColor, backgroundColor: `${brandColor}10` } }}
                                                    onMouseEnter={(e) => { e.currentTarget.style.color = brandColor; e.currentTarget.style.backgroundColor = `${brandColor}10`; }}
                                                    onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                                                    title="View Details"
                                                >
                                                    <Eye size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {!loading && totalPages > 1 && (
                        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-700/30 flex items-center justify-between">
                            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                                Showing <span className="text-slate-700 dark:text-slate-200 font-bold">{(currentPage - 1) * PAGE_SIZE + 1}</span> to <span className="text-slate-700 dark:text-slate-200 font-bold">{Math.min(currentPage * PAGE_SIZE, total)}</span> of <span className="text-slate-700 dark:text-slate-200 font-bold">{total}</span> events
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white transition-all shadow-sm"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                        <button
                                            key={page}
                                            onClick={() => setCurrentPage(page)}
                                            className={`w-8 h-8 rounded-xl text-xs font-bold transition-all ${page === currentPage
                                                ? 'text-white shadow-md'
                                                : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-600 border border-transparent hover:border-slate-200'
                                                }`}
                                            style={page === currentPage ? { backgroundColor: brandColor, boxShadow: `0 4px 6px -1px ${brandColor}33` } : {}}
                                        >
                                            {page}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white transition-all shadow-sm"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    )}
                </motion.div>

            </div>
        </div>
    );
};

export default AdminAuditLogsPage;
