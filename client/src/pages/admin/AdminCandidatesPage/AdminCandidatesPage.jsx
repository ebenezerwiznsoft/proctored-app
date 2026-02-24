import React, { useState, useEffect, useCallback } from 'react';
import {
    Plus, Edit3, Loader2, Calendar, Trash2,
    ChevronLeft, ChevronRight, Search, X, Save,
    UserCircle, Mail, FileUp, Download, UserPlus,
    AlertCircle, CheckCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 10;

// ── Modals ────────────────────────────────────────────────────────────────

const CandidateModal = ({ candidate, onClose, onSaved }) => {
    const { brandColor } = useBranding();
    const [formData, setFormData] = useState({
        firstName: candidate?.firstName || '',
        lastName: candidate?.lastName || '',
        email: candidate?.email || '',
        dob: candidate?.dob ? new Date(candidate.dob).toISOString().split('T')[0] : '',
        role: candidate?.role || 'CANDIDATE'
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isEdit = !!candidate;


    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {

            if (isEdit) {
                await api.put(`/api/admin/candidates/${candidate._id}`, formData);
            } else {
                await api.post('/api/admin/candidates', formData);
            }
            onSaved();

        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save candidate');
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
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${brandColor}20`, color: brandColor }}>
                            {isEdit ? <Edit3 size={18} /> : <Plus size={18} />}
                        </div>
                        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                            {isEdit ? 'Edit Candidate' : 'Add New Candidate'}
                        </h2>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400 dark:text-slate-500 transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="px-4 py-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2 text-sm text-red-600">
                            <X size={14} /> {error}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">First Name</label>
                            <input
                                type="text"
                                value={formData.firstName}
                                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                                placeholder="John"
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:border-blue-500 outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Last Name</label>
                            <input
                                type="text"
                                value={formData.lastName}
                                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                                placeholder="Doe"
                                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:border-blue-500 outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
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
                            placeholder="john.doe@example.com"
                            className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400 ${isEdit
                                ? 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 cursor-not-allowed'
                                : 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600 focus:border-blue-500'
                                }`}
                            required
                            disabled={isEdit}
                        />
                        {isEdit && <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">* Email cannot be changed after creation</p>}
                    </div>


                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Date of Birth</label>
                        <input
                            type="date"
                            value={formData.dob}
                            onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:border-blue-500 outline-none transition-all text-slate-800 dark:text-slate-200 dark:[color-scheme:dark]"
                            required
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 rounded-xl transition-all">
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 px-6 py-2 text-white rounded-xl text-sm font-semibold disabled:opacity-50"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 10px 15px -3px ${brandColor}33`
                            }}
                        >
                            {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            {isEdit ? 'Update Candidate' : 'Create Candidate'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};

const ImportModal = ({ onClose, onImported }) => {
    const { brandColor } = useBranding();
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState(null); // { success, failed, message }

    const handleImport = async () => {
        console.log("Starting import with file:", file);
        if (!file) return;
        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post('/api/admin/candidates/import', formData);
            console.log("Import Response:", res.data);
            setStatus({ success: true, message: res.data.message });
            setTimeout(() => {
                onImported();
                onClose();
            }, 2000);
        } catch (err) {
            console.error("Import Error:", err.response?.data || err.message);
            setStatus({ success: false, message: err.response?.data?.message || 'Import failed' });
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
                className="relative w-full max-w-sm bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex flex-col items-center text-center">
                    <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: `${brandColor}15`, color: brandColor }}>
                        <FileUp size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Bulk Import Candidates</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                        Upload an Excel file with columns: <strong>First Name, Last Name, Email, Date of Birth</strong>.
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-1">
                        Supported formats for Date of Birth: YYYY-MM-DD or DD-MM-YYYY.
                    </p>
                </div>

                <div className="mt-6 border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-2xl p-6 text-center hover:border-indigo-400 transition-all cursor-pointer relative">
                    <input
                        type="file"
                        accept=".xlsx, .xls"
                        onChange={(e) => setFile(e.target.files[0])}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center gap-2">
                        <Download className="text-slate-400 dark:text-slate-500" size={20} />
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                            {file ? file.name : 'Select Excel File'}
                        </span>
                    </div>
                </div>

                {status && (
                    <div className={`mt-4 text-center text-sm font-medium ${status.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {status.message}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3 mt-8">
                    <button onClick={onClose} className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-xl transition-all">
                        Cancel
                    </button>
                    <button
                        onClick={handleImport}
                        disabled={!file || loading}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-xl transition-all disabled:opacity-30"
                        style={{
                            backgroundColor: (file && !loading) ? brandColor : undefined,
                            boxShadow: (file && !loading) ? `0 10px 15px -3px ${brandColor}33` : undefined
                        }}
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : 'Start Import'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const DeleteConfirmModal = ({ candidate, onClose, onConfirm, loading }) => {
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
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Delete Candidate?</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                    Are you sure you want to remove <span className="font-semibold text-slate-800 dark:text-slate-200">"{candidate.firstName} {candidate.lastName}"</span>?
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

const EnrollmentModal = ({ candidate, onClose, onSaved }) => {
    const { brandColor } = useBranding();
    const [exams, setExams] = useState([]);
    const [selectedExam, setSelectedExam] = useState('');
    const [loading, setLoading] = useState(false);
    const [fetchingExams, setFetchingExams] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchExams = async () => {
            try {
                const res = await api.get('/api/admin/exams', { params: { limit: 100 } });
                // Filter out completed exams
                const now = new Date();
                const activeExams = res.data.data.filter(exam => {
                    if (!exam.endTime) return true; // Show drafts or exams without end times
                    return new Date(exam.endTime) > now;
                });
                setExams(activeExams);
            } catch (err) {
                console.error("Failed to fetch exams:", err);
            } finally {
                setFetchingExams(false);
            }
        };
        fetchExams();
    }, []);

    const handleEnroll = async () => {
        if (!selectedExam) return;
        setLoading(true);
        setError('');
        try {
            await api.post(`/api/admin/candidates/${candidate._id}/enroll`, {
                candidateId: candidate._id,
                examId: selectedExam
            });
            onSaved();
            onClose();
        } catch (err) {
            setError(err.response?.data?.message || "Enrollment failed");
        } finally {
            setLoading(false);
        }
    };

    const filteredExams = exams.filter(exam =>
        exam.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <motion.div
                className="relative w-full max-w-md bg-white dark:bg-slate-800 rounded-3xl shadow-2xl overflow-hidden"
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                onClick={e => e.stopPropagation()}
            >
                <div className="p-8 border-b border-slate-50 dark:border-slate-700 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Enroll Candidate</h2>
                        <p className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
                            {candidate.firstName} {candidate.lastName}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl text-slate-400 dark:text-slate-500"><X size={20} /></button>
                </div>

                <div className="p-8 space-y-6">
                    {error && (
                        <div className="p-4 bg-rose-50 dark:bg-rose-900/30 border border-rose-100 dark:border-rose-900/50 rounded-2xl text-rose-600 dark:text-rose-400 text-sm flex items-start gap-3">
                            <AlertCircle size={18} className="shrink-0 mt-0.5" />
                            <span className="font-bold">{error}</span>
                        </div>
                    )}

                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Select Examination</label>
                            <span className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-md">
                                {filteredExams.length} Available
                            </span>
                        </div>

                        {/* Search Input */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
                            <input
                                type="text"
                                placeholder="Search exams..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 outline-none transition-all placeholder:font-medium placeholder:text-slate-400"
                                style={{
                                    borderColor: searchTerm ? brandColor : undefined,
                                }}
                                onFocus={(e) => {
                                    e.currentTarget.style.borderColor = brandColor;
                                    e.currentTarget.style.backgroundColor = '';
                                }}
                                onBlur={(e) => {
                                    if (!searchTerm) {
                                        e.currentTarget.style.borderColor = ''; // slate-200/600
                                        e.currentTarget.style.backgroundColor = ''; // slate-50/700
                                    }
                                }}
                            />
                        </div>

                        {fetchingExams ? (
                            <div className="py-8 flex justify-center"><Loader2 size={24} className="animate-spin text-indigo-500 dark:text-indigo-400" /></div>
                        ) : (
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                                {filteredExams.map(exam => (
                                    <label
                                        key={exam._id}
                                        className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all cursor-pointer group ${selectedExam === exam._id ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-50 dark:border-slate-700/50 hover:border-slate-200 dark:hover:border-slate-600 bg-white dark:bg-slate-800'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`w-3 h-3 rounded-full border-2 ${selectedExam === exam._id ? 'bg-indigo-600 dark:bg-indigo-400 border-indigo-600 dark:border-indigo-400' : 'bg-transparent border-slate-300 dark:border-slate-600 group-hover:border-slate-400 dark:group-hover:border-slate-500'}`} />
                                            <div>
                                                <p className="font-black text-slate-800 dark:text-slate-100 text-sm">{exam.title}</p>
                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                                                    {new Date(exam.startTime).toLocaleDateString()} • {new Date(exam.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </div>
                                        </div>
                                        <input
                                            type="radio" name="exam" value={exam._id} className="hidden"
                                            onChange={() => setSelectedExam(exam._id)}
                                        />
                                        {selectedExam === exam._id && <CheckCircle size={20} className="text-indigo-600 dark:text-indigo-400" />}
                                    </label>
                                ))}
                                {filteredExams.length === 0 && (
                                    <div className="text-center py-8">
                                        <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[10px]">No active exams found</p>
                                        {searchTerm && <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Try a different search term</p>}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex gap-4 pt-4">
                        <button onClick={onClose} className="flex-1 py-4 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-xs uppercase tracking-widest transition-all">
                            Cancel
                        </button>
                        <button
                            onClick={handleEnroll}
                            disabled={!selectedExam || loading}
                            className="flex-[2] py-4 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            style={{
                                backgroundColor: (selectedExam && !loading) ? brandColor : undefined,
                                boxShadow: (selectedExam && !loading) ? `0 10px 15px -3px ${brandColor}33` : undefined
                            }}
                        >
                            {loading && <Loader2 size={16} className="animate-spin" />}
                            Enroll Now
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ── Main Page ──────────────────────────────────────────────────────────────

const AdminCandidatesPage = () => {
    const { brandColor } = useBranding();
    const [candidates, setCandidates] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [importModalOpen, setImportModalOpen] = useState(false);
    const [editingCandidate, setEditingCandidate] = useState(null);
    const [enrollingCandidate, setEnrollingCandidate] = useState(null);
    const [deletingCandidate, setDeletingCandidate] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const [toast, setToast] = useState(null);

    const showToast = (message) => {
        setToast(message);
        setTimeout(() => setToast(null), 3000);
    };

    const fetchCandidates = useCallback(async (page, searchTerm) => {
        setLoading(true);
        try {
            const res = await api.get('/api/admin/candidates', {
                params: { page, limit: PAGE_SIZE, search: searchTerm }
            });
            setCandidates(res.data.data);
            setTotal(res.data.total);
            setTotalPages(res.data.totalPages);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCandidates(currentPage, search);
    }, [currentPage, search, fetchCandidates]);

    useEffect(() => {
        const t = setTimeout(() => setSearch(searchInput), 500);
        return () => clearTimeout(t);
    }, [searchInput]);

    const handleActionSuccess = () => {
        setModalOpen(false);
        setEditingCandidate(null);
        setDeletingCandidate(null);
        fetchCandidates(currentPage, search);
        showToast('Operation completed successfully');
    };

    const handleDelete = async () => {
        if (!deletingCandidate) return;
        setDeleteLoading(true);
        try {
            await api.delete(`/api/admin/candidates/${deletingCandidate._id}`);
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
                {(modalOpen || editingCandidate) && (
                    <CandidateModal
                        candidate={editingCandidate}
                        onClose={() => { setModalOpen(false); setEditingCandidate(null); }}
                        onSaved={handleActionSuccess}
                    />
                )}
                {importModalOpen && (
                    <ImportModal
                        onClose={() => setImportModalOpen(false)}
                        onImported={handleActionSuccess}
                    />
                )}
                {deletingCandidate && (
                    <DeleteConfirmModal
                        candidate={deletingCandidate}
                        onClose={() => setDeletingCandidate(null)}
                        onConfirm={handleDelete}
                        loading={deleteLoading}
                    />
                )}
                {enrollingCandidate && (
                    <EnrollmentModal
                        candidate={enrollingCandidate}
                        onClose={() => setEnrollingCandidate(null)}
                        onSaved={handleActionSuccess}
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
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Candidates</h1>
                        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Manage and monitor students enrolled in your system</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setImportModalOpen(true)}
                            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 transition-all shadow-sm"
                        >
                            <FileUp size={18} /> Bulk Import
                        </button>
                        <button
                            onClick={() => setModalOpen(true)}
                            className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold transition-all"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 10px 15px -3px ${brandColor}33`
                            }}
                        >
                            <Plus size={18} /> Add Candidate
                        </button>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm overflow-hidden mt-8">
                    <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <span className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Candidate List</span>
                            <span className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-lg text-xs font-bold">{total} Total</span>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by name or email..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm w-72 outline-none transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                                style={{
                                    borderColor: searchInput ? brandColor : undefined,
                                }}
                                onFocus={(e) => {
                                    e.currentTarget.style.borderColor = brandColor;
                                    e.currentTarget.style.backgroundColor = 'white';
                                }}
                                onBlur={(e) => {
                                    if (!searchInput) {
                                        e.currentTarget.style.borderColor = '#e2e8f0'; // slate-200
                                        e.currentTarget.style.backgroundColor = '#f8fafc'; // slate-50
                                    }
                                }}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-widest font-bold border-b border-slate-100 dark:border-slate-700">
                                    <th className="px-6 py-4">Candidate</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Joined Date</th>
                                    <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                                {loading ? (
                                    <tr>
                                        <td colSpan="4" className="py-20 text-center">
                                            <Loader2 size={32} className="animate-spin mx-auto text-blue-500" />
                                        </td>
                                    </tr>
                                ) : candidates.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-20 text-center text-slate-400 font-medium uppercase tracking-widest text-[10px]">
                                            No candidates found
                                        </td>
                                    </tr>
                                ) : candidates.map(candidate => (
                                    <tr key={candidate._id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-700/40 transition-all">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="w-9 h-9 rounded-xl flex items-center justify-center font-bold"
                                                    style={{ backgroundColor: `${brandColor}15`, color: brandColor }}
                                                >
                                                    {candidate.firstName[0]}{candidate.lastName[0]}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{candidate.firstName} {candidate.lastName}</div>
                                                    <div className={`text-[10px] font-bold uppercase tracking-tight ${candidate.role === 'PROCTOR' ? 'text-indigo-500' : 'text-slate-400 dark:text-slate-500'}`}>
                                                        {candidate.role === 'PROCTOR' ? 'Proctor' : 'Student'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 font-medium">
                                                <Mail size={14} className="text-slate-400 dark:text-slate-500" />
                                                {candidate.email}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 font-medium">
                                                <Calendar size={14} className="text-slate-400 dark:text-slate-500" />
                                                {new Date(candidate.createdAt).toLocaleDateString()}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                                {candidate.role === 'CANDIDATE' && (
                                                    <button
                                                        onClick={() => setEnrollingCandidate(candidate)}
                                                        className="p-2 text-slate-400 dark:text-slate-500 hover:text-white dark:hover:text-white rounded-lg transition-all hover:scale-105 hover:shadow-md active:scale-95 bg-slate-50 dark:bg-slate-700/50 hover:bg-transparent"
                                                        title="Enroll in Exam"
                                                        onMouseEnter={(e) => {
                                                            e.currentTarget.style.color = 'white';
                                                            e.currentTarget.style.backgroundColor = brandColor;
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            e.currentTarget.style.color = '';
                                                            e.currentTarget.style.backgroundColor = '';
                                                        }}
                                                    >
                                                        <UserPlus size={16} />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => setEditingCandidate(candidate)}
                                                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-white dark:hover:text-white rounded-lg transition-all hover:scale-105 hover:shadow-md active:scale-95 bg-slate-50 dark:bg-slate-700/50 hover:bg-transparent"
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.color = 'white';
                                                        e.currentTarget.style.backgroundColor = brandColor;
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.color = '';
                                                        e.currentTarget.style.backgroundColor = '';
                                                    }}
                                                >
                                                    <Edit3 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => setDeletingCandidate(candidate)}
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
                                Showing <span className="text-slate-800 dark:text-slate-200 font-bold">{(currentPage - 1) * PAGE_SIZE + 1}</span> to <span className="text-slate-800 dark:text-slate-200 font-bold">{Math.min(currentPage * PAGE_SIZE, total)}</span> of <span className="text-slate-800 dark:text-slate-200 font-bold">{total}</span> candidates
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 transition-colors"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 px-3 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg">
                                    {currentPage} / {totalPages}
                                </span>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 transition-colors"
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

export default AdminCandidatesPage;
