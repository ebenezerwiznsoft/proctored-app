import React, { useState, useEffect, useCallback } from 'react';
import {
    Plus, Edit3, Loader2, Calendar, Trash2,
    ChevronLeft, ChevronRight, Search, X, Save,
    Shield, Mail, UserPlus, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 10;

// ── Modals ────────────────────────────────────────────────────────────────

const ProctorModal = ({ proctor, onClose, onSaved }) => {
    const { brandColor } = useBranding();
    const [formData, setFormData] = useState({
        firstName: proctor?.firstName || '',
        lastName: proctor?.lastName || '',
        email: proctor?.email || '',
        dob: proctor?.dob ? new Date(proctor.dob).toISOString().split('T')[0] : '',
        password: '',
        role: 'PROCTOR'
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isEdit = !!proctor;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (isEdit) {
                const updateData = { ...formData };
                delete updateData.email; // Email is immutable
                if (!updateData.password) delete updateData.password;
                await api.put(`/api/admin/proctors/${proctor._id}`, updateData);
            } else {
                await api.post('/api/admin/proctors', formData);
            }
            onSaved();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save proctor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <motion.div
                className="relative w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="h-1.5 w-full" style={{ backgroundColor: brandColor }} />
                <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${brandColor}15`, color: brandColor }}>
                            {isEdit ? <Edit3 size={18} /> : <Plus size={18} />}
                        </div>
                        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                            {isEdit ? 'Edit Proctor' : 'Add New Proctor'}
                        </h2>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400 dark:text-slate-500 transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="px-4 py-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2 text-sm text-red-600">
                            <AlertCircle size={14} /> {error}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">First Name</label>
                            <input
                                type="text"
                                value={formData.firstName}
                                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                                placeholder="Jane"
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
                                style={{ borderColor: formData.firstName ? brandColor : undefined, boxShadow: formData.firstName ? `0 0 0 4px ${brandColor}10` : undefined }}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Last Name</label>
                            <input
                                type="text"
                                value={formData.lastName}
                                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                                placeholder="Smith"
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
                                style={{ borderColor: formData.lastName ? brandColor : undefined, boxShadow: formData.lastName ? `0 0 0 4px ${brandColor}10` : undefined }}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Email Address</label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            placeholder="jane.smith@example.com"
                            className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400 ${isEdit
                                ? 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 cursor-not-allowed'
                                : 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600'
                                }`}
                            style={!isEdit && formData.email ? { borderColor: brandColor, boxShadow: `0 0 0 4px ${brandColor}10` } : {}}
                            required
                            disabled={isEdit}
                        />
                        {isEdit && <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">* Email cannot be modified</p>}
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Account Security</label>
                        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-700 rounded-xl text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed italic">
                            Password is managed automatically during creation. Manual resets are disabled.
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Date of Birth</label>
                        <input
                            type="date"
                            value={formData.dob}
                            onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm outline-none transition-all text-slate-800 dark:text-slate-200 dark:[color-scheme:dark]"
                            style={{ borderColor: formData.dob ? brandColor : undefined, boxShadow: formData.dob ? `0 0 0 4px ${brandColor}10` : undefined }}
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 rounded-xl transition-all">
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 px-6 py-2 text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 10px 15px -3px ${brandColor}44`
                            }}
                        >
                            {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            {isEdit ? 'Update Proctor' : 'Create Proctor'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};

const DeleteConfirmModal = ({ proctor, onClose, onConfirm, loading }) => {
    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <motion.div
                className="relative w-full max-w-sm bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 text-center"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="w-12 h-12 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center mb-4 mx-auto">
                    <Trash2 size={24} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Delete Proctor?</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                    Are you sure you want to remove <span className="font-semibold text-slate-800 dark:text-slate-200">"{proctor.firstName} {proctor.lastName}"</span>? This will be a soft delete.
                </p>

                <div className="grid grid-cols-2 gap-3 mt-8">
                    <button onClick={onClose} disabled={loading} className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-xl transition-all">
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all shadow-lg shadow-rose-200 disabled:opacity-30"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : 'Delete'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const AdminProctorsPage = () => {
    const { brandColor } = useBranding();
    const [proctors, setProctors] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingProctor, setEditingProctor] = useState(null);
    const [deletingProctor, setDeletingProctor] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const [toast, setToast] = useState(null);

    const showToast = (message) => {
        setToast(message);
        setTimeout(() => setToast(null), 3000);
    };

    const fetchProctors = useCallback(async (page, searchTerm) => {
        setLoading(true);
        try {
            const res = await api.get('/api/admin/proctors', {
                params: { page, limit: PAGE_SIZE, search: searchTerm }
            });
            setProctors(res.data.data);
            setTotal(res.data.total);
            setTotalPages(res.data.totalPages);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProctors(currentPage, search);
    }, [currentPage, search, fetchProctors]);

    useEffect(() => {
        const t = setTimeout(() => setSearch(searchInput), 500);
        return () => clearTimeout(t);
    }, [searchInput]);

    const handleActionSuccess = () => {
        setModalOpen(false);
        setEditingProctor(null);
        setDeletingProctor(null);
        fetchProctors(currentPage, search);
        showToast('Operation completed successfully');
    };

    const handleDelete = async () => {
        if (!deletingProctor) return;
        setDeleteLoading(true);
        try {
            await api.delete(`/api/admin/proctors/${deletingProctor._id}`);
            handleActionSuccess();
        } catch (err) {
            console.error('Delete failed:', err);
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-transparent p-8 font-sans">
            <AnimatePresence>
                {(modalOpen || editingProctor) && (
                    <ProctorModal
                        proctor={editingProctor}
                        onClose={() => { setModalOpen(false); setEditingProctor(null); }}
                        onSaved={handleActionSuccess}
                    />
                )}
                {deletingProctor && (
                    <DeleteConfirmModal
                        proctor={deletingProctor}
                        onClose={() => setDeletingProctor(null)}
                        onConfirm={handleDelete}
                        loading={deleteLoading}
                    />
                )}
                {toast && (
                    <motion.div
                        className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-xl text-sm"
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                    >
                        {toast}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 text-white rounded-2xl flex items-center justify-center shadow-lg" style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}>
                            <Shield size={24} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Proctors</h1>
                            <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Manage exam supervisors and monitoring personnel</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setModalOpen(true)}
                        className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold transition-all shadow-lg"
                        style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}
                    >
                        <Plus size={18} /> Add Proctor
                    </button>
                </div>

                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm overflow-hidden mt-8">
                    <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <span className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Team Portal</span>
                            <span className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 px-2 py-0.5 rounded-lg text-xs font-bold">{total} Proctors</span>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by name or email..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm w-72 outline-none transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                                style={{ borderColor: searchInput ? brandColor : undefined, boxShadow: searchInput ? `0 0 0 4px ${brandColor}10` : undefined }}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-widest font-bold border-b border-slate-100 dark:border-slate-700">
                                    <th className="px-6 py-4">Proctor Identity</th>
                                    <th className="px-6 py-4">Contact Info</th>
                                    <th className="px-6 py-4">Deployment Date</th>
                                    <th className="px-6 py-4 text-right">Operations</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                                {loading ? (
                                    <tr>
                                        <td colSpan="4" className="py-20 text-center">
                                            <Loader2 size={32} className="animate-spin mx-auto" style={{ color: brandColor }} />
                                        </td>
                                    </tr>
                                ) : proctors.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-20 text-center text-slate-400 font-medium uppercase tracking-widest text-[10px]">
                                            No proctors recruited yet
                                        </td>
                                    </tr>
                                ) : proctors.map(proctor => (
                                    <tr key={proctor._id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-700/40 transition-all">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold" style={{ backgroundColor: `${brandColor}15`, color: brandColor }}>
                                                    {proctor.firstName[0]}{proctor.lastName[0]}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{proctor.firstName} {proctor.lastName}</div>
                                                    <div className="text-[10px] font-bold uppercase tracking-tight" style={{ color: brandColor }}>
                                                        Exam Supervisor
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 font-medium">
                                                <Mail size={14} className="text-slate-400" />
                                                {proctor.email}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 font-medium">
                                                <Calendar size={14} className="text-slate-400" />
                                                {new Date(proctor.createdAt).toLocaleDateString()}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                                <button
                                                    onClick={() => setEditingProctor(proctor)}
                                                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-white dark:hover:text-white rounded-lg transition-all hover:scale-105 hover:shadow-md active:scale-95 bg-slate-50 dark:bg-slate-700/50 hover:bg-transparent"
                                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = brandColor}
                                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}
                                                >
                                                    <Edit3 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => setDeletingProctor(proctor)}
                                                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-rose-50 dark:hover:bg-rose-900/40 rounded-lg transition-all hover:scale-105 hover:shadow-md active:scale-95"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!loading && totalPages > 1 && (
                        <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-700/30 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                Showing <span className="text-slate-800 dark:text-slate-200 font-bold">{(currentPage - 1) * PAGE_SIZE + 1}</span> to <span className="text-slate-800 dark:text-slate-200 font-bold">{Math.min(currentPage * PAGE_SIZE, total)}</span> of <span className="text-slate-800 dark:text-slate-200 font-bold">{total}</span> personnel
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="p-2 transition-all disabled:opacity-30"
                                    style={{ color: currentPage !== 1 ? brandColor : '#cbd5e1' }}
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <span className="text-xs font-bold px-3 py-1 bg-white dark:bg-slate-700 border rounded-lg" style={{ color: brandColor, borderColor: brandColor }}>
                                    {currentPage} / {totalPages}
                                </span>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="p-2 transition-all disabled:opacity-30"
                                    style={{ color: currentPage !== totalPages ? brandColor : '#cbd5e1' }}
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminProctorsPage;
