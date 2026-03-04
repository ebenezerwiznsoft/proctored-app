import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus, Search, Edit3, Trash2, Calendar, Clock,
    Shield, Camera, Monitor, Globe, ChevronLeft,
    ChevronRight, X, Save, AlertCircle, CheckCircle2,
    BookOpen, Trophy, History, Loader2, StopCircle, UserPlus, BarChart2, Mic, Copy
} from 'lucide-react';

import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 5;
const formatDateForInput = (dateString) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return '';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const getExamStatus = (startTime, endTime, brandColor) => {
    if (!startTime || !endTime) return { label: 'Draft', color: 'bg-slate-100 text-slate-500 border-slate-200' };

    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (now > end) {
        return { label: 'Completed', color: 'bg-rose-50 text-rose-600 border-rose-100' };
    }
    if (now >= start && now <= end) {
        return { label: 'Live', color: 'bg-emerald-50 text-emerald-600 border-emerald-100' };
    }
    if (now < start) {
        return {
            label: 'Scheduled',
            color: 'border-opacity-20',
            style: {
                backgroundColor: `${brandColor}10`,
                color: brandColor,
                borderColor: brandColor
            }
        };
    }
    return { label: 'Draft', color: 'bg-slate-100 text-slate-500 border-slate-200' };
};

const DeleteConfirmModal = ({ exam, onClose, onConfirm, loading }) => {
    const { brandColor } = useBranding();
    const [confirmName, setConfirmName] = useState('');
    const isMatch = confirmName === exam.title;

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
                    <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mb-4">
                        <Trash2 size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Delete Exam?</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 px-1">
                        Are you sure you want to delete <span className="font-semibold text-slate-800 dark:text-slate-200">"{exam.title}"</span>? This will remove all associated results.
                    </p>

                    <div className="w-full mt-6 space-y-2 text-left">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            Type the exam name to confirm
                        </label>
                        <input
                            type="text"
                            placeholder={exam.title}
                            value={confirmName}
                            onChange={(e) => setConfirmName(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl py-2.5 px-4 text-sm focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 focus:bg-white dark:focus:bg-slate-700 text-slate-800 dark:text-slate-200 transition-all outline-none"
                            autoFocus
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-8">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading || !isMatch}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all shadow-lg shadow-rose-200 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : 'Delete Exam'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const EndConfirmModal = ({ exam, onClose, onConfirm, loading }) => {
    const { brandColor } = useBranding();
    const [confirmName, setConfirmName] = useState('');
    const isValid = confirmName === exam.title;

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
                    <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mb-4">
                        <StopCircle size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">End Exam Now?</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 px-1">
                        This will force-submit all active student sessions for <span className="font-semibold text-slate-800 dark:text-slate-200">"{exam.title}"</span>.
                    </p>
                </div>

                <div className="mt-6">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">
                        Type Exam Name to Confirm
                    </label>
                    <input
                        type="text"
                        value={confirmName}
                        onChange={(e) => setConfirmName(e.target.value)}
                        placeholder={exam.title}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all outline-none text-slate-800 dark:text-slate-200"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3 mt-8">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading || !isValid}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-all shadow-lg shadow-amber-200 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : 'End Exam'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};


// ── Main Component ─────────────────────────────────────────────────────────────

const ExamModal = ({ exam, courses, onClose, onSaved }) => {
    const { brandColor } = useBranding();
    const scrollRef = React.useRef(null);
    const [formData, setFormData] = useState(exam ? {
        ...exam,
        requireWebcam: !!exam.requireWebcam,
        requireScreenShare: !!exam.requireScreenShare,
        requireMic: !!exam.requireMic,
        browserLock: !!exam.browserLock
    } : {
        title: '',
        description: '',
        course: '',
        duration: 60,
        passPercentage: 60,
        startTime: '',
        endTime: '',
        requireWebcam: false,
        requireScreenShare: false,
        requireMic: false,
        browserLock: false
    });
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [generalError, setGeneralError] = useState('');

    React.useEffect(() => {
        if (generalError && scrollRef.current) {
            scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [generalError]);

    const handleFieldChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (fieldErrors[field]) {
            setFieldErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errors = {};

        // Client-side validation
        if (!formData.title?.trim()) errors.title = 'Exam title is required';
        if (!formData.course) errors.course = 'Please select a course';
        if (!formData.duration || formData.duration < 1) errors.duration = 'Duration must be at least 1 min';

        const pass = parseInt(formData.passPercentage);
        if (isNaN(pass) || pass < 0 || pass > 100) {
            errors.passPercentage = 'Must be between 0 and 100';
        }

        if (formData.startTime && formData.endTime) {
            if (new Date(formData.endTime) <= new Date(formData.startTime)) {
                errors.endTime = 'End time must be after start time';
            }
        }

        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setLoading(true);
        setFieldErrors({});
        setGeneralError('');
        try {
            if (exam) {
                await api.put(`/api/admin/exams/${exam._id}`, formData);
            } else {
                await api.post('/api/admin/exams', formData);
            }
            onSaved();
        } catch (err) {
            setGeneralError(err.response?.data?.message || 'Failed to save exam');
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
                className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
                onClick={e => e.stopPropagation()}
            >
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-white dark:bg-slate-800 sticky top-0 z-10">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{exam ? 'Edit Exam' : 'Create New Exam'}</h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors text-slate-400 dark:text-slate-500"><X size={20} /></button>
                </div>

                <form ref={scrollRef} onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
                    <AnimatePresence>
                        {generalError && (
                            <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: [0, -10, 10, -10, 10, 0] }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.5 }}
                                className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm flex items-start gap-3 shadow-sm"
                            >
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                <div className="space-y-1">
                                    <p className="font-bold">Action Blocked</p>
                                    <p className="font-medium leading-relaxed opacity-90">{generalError}</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2 col-span-full">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                Exam Title <span className="text-rose-500">*</span>
                            </label>
                            <input
                                required
                                className="w-full bg-slate-50 dark:bg-slate-700/50 border rounded-xl px-4 py-3 text-sm focus:ring-4 outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
                                style={{
                                    borderColor: fieldErrors.title ? '#f43f5e' : (formData.title ? brandColor : '#e2e8f0'),
                                    boxShadow: (formData.title && !fieldErrors.title) ? `0 0 0 4px ${brandColor}10` : undefined
                                }}
                                placeholder="e.g. Midterm Data Structures"
                                value={formData.title}
                                onChange={e => handleFieldChange("title", e.target.value)}
                            />
                            {fieldErrors.title && <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">{fieldErrors.title}</p>}
                        </div>

                        <div className="space-y-2 col-span-full">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Description</label>
                            <textarea
                                className="w-full bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3 text-sm focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500/50 outline-none transition-all min-h-[80px] text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
                                placeholder="Brief summary of the exam syllabus..."
                                value={formData.description}
                                onChange={e => setFormData({ ...formData, description: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                Associated Course <span className="text-rose-500">*</span>
                            </label>
                            <select
                                required
                                className={`w-full bg-slate-50 dark:bg-slate-700/50 border rounded-xl px-4 py-3 text-sm focus:ring-4 outline-none transition-all text-slate-800 dark:text-slate-200 ${fieldErrors.course ? 'border-rose-500 focus:ring-rose-500/10' : 'border-slate-200 dark:border-slate-600 focus:ring-blue-500/5 focus:border-blue-500/50'
                                    }`}
                                value={formData.course}
                                onChange={e => handleFieldChange("course", e.target.value)}
                            >
                                <option value="">Select a course</option>
                                {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                            </select>
                            {fieldErrors.course && <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">{fieldErrors.course}</p>}
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                Duration (Minutes) <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    required
                                    min="1"
                                    className={`w-full bg-slate-50 dark:bg-slate-700/50 border rounded-xl pl-10 pr-4 py-3 text-sm focus:ring-4 outline-none transition-all text-slate-800 dark:text-slate-200 ${fieldErrors.duration ? 'border-rose-500 focus:ring-rose-500/10' : 'border-slate-200 dark:border-slate-600 focus:ring-blue-500/5 focus:border-blue-500/50'
                                        }`}
                                    value={formData.duration}
                                    onChange={e => handleFieldChange("duration", e.target.value)}
                                />
                                <Clock className={`absolute left-3.5 top-3.5 ${fieldErrors.duration ? 'text-rose-400' : 'text-slate-400'}`} size={16} />
                            </div>
                            {fieldErrors.duration && <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">{fieldErrors.duration}</p>}
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                Pass Percentage (%) <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    max="100"
                                    className={`w-full bg-slate-50 dark:bg-slate-700/50 border rounded-xl pl-10 pr-4 py-3 text-sm focus:ring-4 outline-none transition-all text-slate-800 dark:text-slate-200 ${fieldErrors.passPercentage ? 'border-rose-500 focus:ring-rose-500/10' : 'border-slate-200 dark:border-slate-600 focus:ring-blue-500/5 focus:border-blue-500/50'
                                        }`}
                                    value={formData.passPercentage}
                                    onChange={e => {
                                        let val = parseInt(e.target.value);
                                        if (isNaN(val)) val = '';
                                        else if (val > 100) val = 100;
                                        else if (val < 0) val = 0;
                                        handleFieldChange("passPercentage", val);
                                    }}
                                />
                                <Trophy className={`absolute left-3.5 top-3.5 ${fieldErrors.passPercentage ? 'text-rose-400' : 'text-slate-400'}`} size={16} />
                            </div>
                            {fieldErrors.passPercentage && <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">{fieldErrors.passPercentage}</p>}
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Start Time</label>
                            <input
                                type="datetime-local"
                                className="w-full bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3 text-sm focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500/50 outline-none transition-all text-slate-800 dark:text-slate-200"
                                value={formatDateForInput(formData.startTime)}
                                onChange={e => handleFieldChange("startTime", e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">End Time</label>
                            <input
                                type="datetime-local"
                                className={`w-full bg-slate-50 dark:bg-slate-700/50 border rounded-xl px-4 py-3 text-sm focus:ring-4 outline-none transition-all text-slate-800 dark:text-slate-200 ${fieldErrors.endTime ? 'border-rose-500 focus:ring-rose-500/10' : 'border-slate-200 dark:border-slate-600 focus:ring-blue-500/5 focus:border-blue-500/50'
                                    }`}
                                value={formatDateForInput(formData.endTime)}
                                onChange={e => handleFieldChange("endTime", e.target.value)}
                            />
                            {fieldErrors.endTime && <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">{fieldErrors.endTime}</p>}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-700 pb-2">Proctoring Settings</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, requireWebcam: !formData.requireWebcam })}
                                className="p-3 rounded-xl border flex flex-col items-center gap-2 transition-all bg-white dark:bg-slate-800"
                                style={{
                                    borderColor: formData.requireWebcam ? brandColor : '#e2e8f0',
                                    color: formData.requireWebcam ? brandColor : '#94a3b8',
                                    backgroundColor: formData.requireWebcam ? `${brandColor}10` : 'white'
                                }}
                            >
                                <Camera size={20} />
                                <span className="text-[10px] font-bold">Webcam</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, requireScreenShare: !formData.requireScreenShare })}
                                className="p-3 rounded-xl border flex flex-col items-center gap-2 transition-all bg-white dark:bg-slate-800"
                                style={{
                                    borderColor: formData.requireScreenShare ? brandColor : '#e2e8f0',
                                    color: formData.requireScreenShare ? brandColor : '#94a3b8',
                                    backgroundColor: formData.requireScreenShare ? `${brandColor}10` : 'white'
                                }}
                            >
                                <Monitor size={20} />
                                <span className="text-[10px] font-bold">Screen Share</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, requireMic: !formData.requireMic })}
                                className="p-3 rounded-xl border flex flex-col items-center gap-2 transition-all bg-white dark:bg-slate-800"
                                style={{
                                    borderColor: formData.requireMic ? brandColor : '#e2e8f0',
                                    color: formData.requireMic ? brandColor : '#94a3b8',
                                    backgroundColor: formData.requireMic ? `${brandColor}10` : 'white'
                                }}
                            >
                                <Mic size={20} />
                                <span className="text-[10px] font-bold">Microphone</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, browserLock: !formData.browserLock })}
                                className="p-3 rounded-xl border flex flex-col items-center gap-2 transition-all bg-white dark:bg-slate-800"
                                style={{
                                    borderColor: formData.browserLock ? brandColor : '#e2e8f0',
                                    color: formData.browserLock ? brandColor : '#94a3b8',
                                    backgroundColor: formData.browserLock ? `${brandColor}10` : 'white'
                                }}
                            >
                                <Globe size={20} />
                                <span className="text-[10px] font-bold">Browser Lock</span>
                            </button>
                        </div>
                    </div>
                </form>

                <div className="p-6 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex items-center justify-end gap-3 sticky bottom-0">
                    <button onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors">Cancel</button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="px-6 py-2.5 disabled:opacity-50 text-white text-sm font-bold rounded-xl transition-all flex items-center gap-2"
                        style={{
                            backgroundColor: brandColor,
                            boxShadow: `0 10px 15px -3px ${brandColor}33`
                        }}
                    >
                        {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={18} />}
                        {exam ? 'Update Exam' : 'Create Exam'}
                    </button>
                </div>
            </motion.div>
        </motion.div >
    );
};

const RegistrationModal = ({ exam, onClose }) => {
    const { brandColor } = useBranding();
    const [candidates, setCandidates] = useState([]);
    const [enrolledIds, setEnrolledIds] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [processingId, setProcessingId] = useState(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [allRes, enrolledRes] = await Promise.all([
                api.get('/api/admin/candidates', { params: { limit: 100, search } }),
                api.get(`/api/admin/exams/${exam._id}/candidates`)
            ]);
            setCandidates(allRes.data.data);
            setEnrolledIds(new Set(enrolledRes.data.data.map(c => c._id)));
        } catch (err) {
            console.error("Failed to fetch registration data:", err);
        } finally {
            setLoading(false);
        }
    }, [exam._id, search]);

    useEffect(() => {
        const timer = setTimeout(fetchData, 300);
        return () => clearTimeout(timer);
    }, [fetchData]);

    const toggleRegistration = async (candidateId) => {
        setProcessingId(candidateId);
        const isRegistered = enrolledIds.has(candidateId);
        try {
            if (isRegistered) {
                await api.delete(`/api/admin/candidates/${candidateId}/enroll`, { data: { examId: exam._id } });
                setEnrolledIds(prev => {
                    const next = new Set(prev);
                    next.delete(candidateId);
                    return next;
                });
            } else {
                await api.post(`/api/admin/candidates/${candidateId}/enroll`, { examId: exam._id });
                setEnrolledIds(prev => new Set(prev).add(candidateId));
            }
        } catch (err) {
            alert(err.response?.data?.message || "Action failed");
        } finally {
            setProcessingId(null);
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
                className="bg-white dark:bg-slate-800 rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]"
                onClick={e => e.stopPropagation()}
            >
                <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Register Candidates</h2>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">{exam.title}</p>
                    </div>
                    <button onClick={onClose} className="p-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors text-slate-400 dark:text-slate-500"><X size={20} /></button>
                </div>

                <div className="p-6 pb-2">
                    <div className="relative group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} style={{ color: search ? brandColor : undefined }} />
                        <input
                            className="w-full bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3 text-sm font-medium outline-none focus:ring-4 transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
                            style={{
                                borderColor: search ? brandColor : '#e2e8f0',
                                boxShadow: search ? `0 0 0 4px ${brandColor}10` : undefined
                            }}
                            placeholder="Search by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 custom-scrollbar">
                    {loading ? (
                        <div className="py-20 flex flex-col items-center gap-3">
                            <Loader2 className="text-blue-500 animate-spin" size={24} />
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Updating Roster...</p>
                        </div>
                    ) : candidates.length === 0 ? (
                        <div className="py-20 text-center">
                            <p className="text-sm font-bold text-slate-400 italic">No candidates found</p>
                        </div>
                    ) : (
                        candidates.map(candidate => (
                            <div key={candidate._id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/30 border border-slate-100 dark:border-slate-700/50 rounded-2xl group transition-all hover:bg-white dark:hover:bg-slate-700/80 hover:shadow-sm" style={{ borderColor: enrolledIds.has(candidate._id) ? `${brandColor}40` : undefined }}>
                                <div className="flex items-center gap-4">
                                    <div
                                        className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs"
                                        style={{
                                            backgroundColor: enrolledIds.has(candidate._id) ? `${brandColor}20` : '#e2e8f0',
                                            color: enrolledIds.has(candidate._id) ? brandColor : '#64748b'
                                        }}
                                    >
                                        {candidate.firstName.charAt(0)}{candidate.lastName.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-800 dark:text-slate-200">{candidate.firstName} {candidate.lastName}</p>
                                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-tight">{candidate.email}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => toggleRegistration(candidate._id)}
                                    disabled={processingId === candidate._id}
                                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${enrolledIds.has(candidate._id)
                                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 dark:shadow-none'
                                        : 'bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:text-blue-600'
                                        }`}
                                >
                                    {processingId === candidate._id ? <Loader2 size={12} className="animate-spin mx-auto" /> :
                                        enrolledIds.has(candidate._id) ? 'Registered' : 'Register'}
                                </button>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                        Total Selected: <span style={{ color: brandColor }}>{enrolledIds.size}</span>
                    </p>
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                        style={{ backgroundColor: brandColor }}
                    >
                        Done
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const AdminExamsPage = () => {
    const { brandColor } = useBranding();
    const navigate = useNavigate();
    const [exams, setExams] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [scheduledTotal, setScheduledTotal] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [filters, setFilters] = useState({
        course: '',
        status: '',
        startDate: '',
        endDate: ''
    });
    const [modalOpen, setModalOpen] = useState(false);
    const [editingExam, setEditingExam] = useState(null);
    const [registeringExam, setRegisteringExam] = useState(null);
    const [deletingExam, setDeletingExam] = useState(null);
    const [endingExam, setEndingExam] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [endLoading, setEndLoading] = useState(false);
    const [cloningExam, setCloningExam] = useState(null);
    const [cloneLoading, setCloneLoading] = useState(false);
    const [toast, setToast] = useState(null);

    const fetchExams = useCallback(async (page, query, activeFilters) => {
        setLoading(true);
        try {
            const res = await api.get('/api/admin/exams', {
                params: {
                    page,
                    limit: PAGE_SIZE,
                    search: query,
                    ...activeFilters
                }
            });
            setExams(res.data.data);
            setTotal(res.data.total);
            setScheduledTotal(res.data.scheduledCount);
        } catch (err) {
            console.error("Failed to fetch exams:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchCourses = async () => {
        try {
            const res = await api.get('/api/admin/courses', { params: { limit: 100 } });
            setCourses(res.data.data);
        } catch (err) {
            console.error("Failed to fetch courses:", err);
        }
    };

    useEffect(() => {
        fetchExams(currentPage, search, filters);
    }, [currentPage, search, filters, fetchExams]);

    useEffect(() => {
        fetchCourses();
    }, []);

    const showToast = (message) => {
        setToast(message);
        setTimeout(() => setToast(null), 3000);
    };

    const handleSaved = () => {
        setModalOpen(false);
        setEditingExam(null);
        fetchExams(currentPage, search, filters);
        showToast(editingExam ? 'Exam updated!' : 'Exam created!');
    };

    const handleDelete = async () => {
        if (!deletingExam) return;
        setDeleteLoading(true);
        try {
            await api.delete(`/api/admin/exams/${deletingExam._id}`);
            setDeletingExam(null);
            fetchExams(currentPage, search, filters);
            showToast('Exam deleted successfully');
        } catch (err) {
            console.error("Delete failed:", err);
            showToast('Failed to delete exam');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleEndNow = async () => {
        if (!endingExam) return;
        setEndLoading(true);
        try {
            await api.put(`/api/admin/exams/${endingExam._id}`, {
                ...endingExam,
                endTime: new Date().toISOString()
            });
            setEndingExam(null);
            fetchExams(currentPage, search, filters);
            showToast('Exam ended successfully');
        } catch (err) {
            console.error("End Now failed:", err);
            showToast('Failed to end exam');
        } finally {
            setEndLoading(false);
        }
    };

    const handleClone = async () => {
        if (!cloningExam) return;
        setCloneLoading(true);
        try {
            const res = await api.post(`/api/admin/exams/${cloningExam._id}/clone`);
            await fetchExams(currentPage, search, filters);
            setCloningExam(null);
            const cloned = res.data?.data;
            showToast(cloned?.title ? `Cloned "${cloned.title}"` : 'Exam cloned!');
        } catch (err) {
            console.error("Clone failed:", err);
            showToast(err.response?.data?.message || 'Failed to clone exam');
        } finally {
            setCloneLoading(false);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setCurrentPage(1);
    };

    const clearFilters = () => {
        setFilters({ course: '', status: '', startDate: '', endDate: '' });
        setSearch('');
        setSearchInput('');
        setCurrentPage(1);
    };

    const hasActiveFilters = search || filters.course || filters.status || filters.startDate || filters.endDate;

    return (
        <div className="min-h-screen bg-transparent p-1 font-sans">

            <AnimatePresence>
                {modalOpen && (
                    <ExamModal
                        exam={editingExam}
                        courses={courses}
                        onClose={() => { setModalOpen(false); setEditingExam(null); }}
                        onSaved={handleSaved}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {deletingExam && (
                    <DeleteConfirmModal
                        exam={deletingExam}
                        loading={deleteLoading}
                        onClose={() => setDeletingExam(null)}
                        onConfirm={handleDelete}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {cloningExam && (
                    <motion.div
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !cloneLoading && setCloningExam(null)}
                    >
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
                        <motion.div
                            className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 border border-slate-100 dark:border-slate-700"
                            initial={{ opacity: 0, scale: 0.95, y: 16 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 16 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                                    style={{ backgroundColor: `${brandColor}15`, color: brandColor }}
                                >
                                    <Copy size={20} />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                        Clone this exam?
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        This will create a new draft copy of{" "}
                                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                                            "{cloningExam?.title}"
                                        </span>{" "}
                                        with the same questions and proctoring settings, but without any start or end
                                        time so you can schedule it later.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                                <span className="uppercase tracking-widest font-black">
                                    Action: <span className="text-slate-600 dark:text-slate-300">Clone Exam</span>
                                </span>
                                <span className="font-semibold">
                                    Duration: {cloningExam?.duration} min
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mt-7">
                                <button
                                    type="button"
                                    onClick={() => setCloningExam(null)}
                                    disabled={cloneLoading}
                                    className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClone}
                                    disabled={cloneLoading}
                                    className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-xl transition-all shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                                    style={{
                                        backgroundColor: brandColor,
                                        boxShadow: `0 12px 20px -6px ${brandColor}40`
                                    }}
                                >
                                    {cloneLoading ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />}
                                    {cloneLoading ? 'Cloning...' : 'Clone Exam'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>


            <AnimatePresence>
                {endingExam && (
                    <EndConfirmModal
                        exam={endingExam}
                        loading={endLoading}
                        onClose={() => setEndingExam(null)}
                        onConfirm={handleEndNow}
                    />
                )}
            </AnimatePresence>


            <AnimatePresence>
                {registeringExam && (
                    <RegistrationModal
                        exam={registeringExam}
                        onClose={() => setRegisteringExam(null)}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {toast && (
                    <motion.div
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                        className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700"
                    >
                        <CheckCircle2 size={18} className="text-emerald-400" />
                        <span className="text-sm font-medium">{toast}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="max-w-6xl mx-auto space-y-6 pb-20">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div
                            className="p-3 rounded-2xl shadow-lg"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 10px 15px -3px ${brandColor}33`
                            }}
                        >
                            <Shield className="text-white w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">Examinations</h1>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm flex items-center gap-2 mt-0.5">
                                <BookOpen size={14} /> Total <span className="font-bold text-slate-800 dark:text-slate-200">{hasActiveFilters ? total : scheduledTotal}</span> {hasActiveFilters ? 'results found' : 'scheduled tests'}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => setModalOpen(true)}
                        className="flex items-center gap-2.5 px-6 py-3 text-white rounded-2xl font-bold transition-all shadow-xl group"
                        style={{
                            backgroundColor: brandColor,
                            boxShadow: `0 10px 15px -3px ${brandColor}33`
                        }}
                    >
                        <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                        Create Exam
                    </button>
                </div>

                {/* Search & Filter Bar */}
                <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-200/60 dark:border-slate-700 p-6 shadow-sm space-y-6">
                    <div className="flex flex-col lg:flex-row gap-4">
                        {/* Search Input */}
                        <div className="relative group flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} style={{ color: searchInput ? brandColor : undefined }} />
                            <input
                                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3 text-sm font-medium outline-none transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                                style={{
                                    borderColor: searchInput ? brandColor : '#e2e8f0',
                                    boxShadow: searchInput ? `0 0 0 4px ${brandColor}10` : undefined
                                }}
                                placeholder="Search by title..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        setSearch(searchInput);
                                        setCurrentPage(1);
                                    }
                                }}
                            />
                        </div>

                        {/* Status Filter */}
                        <div className="w-full lg:w-48">
                            <select
                                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-bold text-slate-600 dark:text-slate-300 outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500/30 transition-all appearance-none cursor-pointer"
                                value={filters.status}
                                onChange={(e) => handleFilterChange('status', e.target.value)}
                            >
                                <option value="">All Status</option>
                                <option value="LIVE">Live</option>
                                <option value="SCHEDULED">Scheduled</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="DRAFT">Draft</option>
                            </select>
                        </div>

                        {/* Course Filter */}
                        <div className="w-full lg:w-64">
                            <select
                                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-bold text-slate-600 dark:text-slate-300 outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500/30 transition-all appearance-none cursor-pointer"
                                value={filters.course}
                                onChange={(e) => handleFilterChange('course', e.target.value)}
                            >
                                <option value="">All Courses</option>
                                {courses.map(c => (
                                    <option key={c._id} value={c._id}>{c.title}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-col lg:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                        <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Date Range</span>
                                <input
                                    type="date"
                                    className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 outline-none focus:border-blue-500/50 dark:[color-scheme:dark]"
                                    value={filters.startDate}
                                    onChange={(e) => handleFilterChange('startDate', e.target.value)}
                                />
                                <span className="text-slate-300">to</span>
                                <input
                                    type="date"
                                    className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 outline-none focus:border-blue-500/50 dark:[color-scheme:dark]"
                                    value={filters.endDate}
                                    onChange={(e) => handleFilterChange('endDate', e.target.value)}
                                />
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <button
                                onClick={clearFilters}
                                className="flex items-center gap-2 text-xs font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest transition-all"
                            >
                                <X size={14} /> Clear All Filters
                            </button>
                        )}
                    </div>
                </div>

                {/* Exams Grid/List */}
                <div className="grid grid-cols-1 gap-4">
                    {loading ? (
                        <div className="py-20 text-center space-y-4">
                            <div className="relative inline-flex">
                                <div className="w-12 h-12 border-4 border-slate-100 border-t-blue-600 rounded-full animate-spin" />
                            </div>
                            <p className="text-sm font-bold text-slate-400 animate-pulse">Scanning server for tests...</p>
                        </div>
                    ) : exams.length === 0 ? (
                        <div className="py-20 bg-white rounded-3xl border border-slate-200/60 border-dashed text-center">
                            <div className="p-4 bg-slate-50 rounded-full w-fit mx-auto mb-4">
                                <History size={32} className="text-slate-300" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-700">No Exams Found</h3>
                            <p className="text-slate-400 text-sm max-w-xs mx-auto mt-2">Try adjusting your search or create your first proctored examination.</p>
                        </div>
                    ) : (
                        exams.map((exam) => (
                            <motion.div
                                key={exam._id}
                                initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
                                className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:shadow-slate-100 dark:hover:shadow-none transition-all duration-300 group"
                                style={{ borderColor: undefined }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = `${brandColor}40`;
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = '#e2e8f0'; // slate-200
                                }}
                            >
                                <div className="flex flex-col md:flex-row gap-6">
                                    {/* Left: Timing & Status */}
                                    <div className="md:w-48 flex flex-col justify-center items-center md:items-start text-center md:text-left border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-700 pb-4 md:pb-0 md:pr-6">
                                        <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                                            <Calendar size={12} /> Scheduled Date
                                        </div>
                                        <span className="text-base font-bold text-slate-800 dark:text-slate-100 leading-tight">
                                            {exam.startTime ? new Date(exam.startTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Flexible'}
                                        </span>
                                        <span className="text-xs font-semibold text-slate-400 mt-1">
                                            {exam.startTime ? (
                                                <>
                                                    {new Date(exam.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    {exam.endTime && ` - ${new Date(exam.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                                                </>
                                            ) : 'No specific time'}
                                        </span>


                                        <div className="mt-4 flex items-center gap-2 bg-slate-50 dark:bg-slate-700 rounded-full px-3 py-1 border border-slate-100 dark:border-slate-600">
                                            <Clock size={12} style={{ color: brandColor }} />
                                            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{exam.duration}m Duration</span>
                                        </div>
                                    </div>

                                    {/* Center: Info */}
                                    <div className="flex-1 space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span
                                                        className={`px-2.5 py-0.5 border rounded-lg text-[10px] font-bold uppercase tracking-tight ${exam.course?.isDeleted ? 'bg-red-50 text-red-600 border-red-100' : ''}`}
                                                        style={exam.course?.isDeleted ? {} : {
                                                            backgroundColor: `${brandColor}10`,
                                                            color: brandColor,
                                                            borderColor: `${brandColor}30`
                                                        }}
                                                    >
                                                        {exam.course?.isDeleted ? `[Deleted] ${exam.course?.title}` : (exam.course?.title || 'Open Course')}
                                                    </span>

                                                    {(() => {
                                                        const status = getExamStatus(exam.startTime, exam.endTime, brandColor);
                                                        return (
                                                            <span className={`px-2.5 py-0.5 border rounded-lg text-[10px] font-bold uppercase tracking-tight flex items-center gap-1.5 ${status.color}`} style={status.style}>
                                                                {status.label === 'Live' && (
                                                                    <span className="relative flex h-2 w-2">
                                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 animate-heartbeat"></span>
                                                                    </span>
                                                                )}
                                                                {status.label}
                                                            </span>
                                                        );
                                                    })()}

                                                    {(() => {
                                                        const status = getExamStatus(exam.startTime, exam.endTime, brandColor);
                                                        const showWarning = (status.label === 'Live' || status.label === 'Scheduled') && !exam.isAssigned;
                                                        if (!showWarning) return null;

                                                        return (
                                                            <span className="px-2.5 py-0.5 border border-amber-200 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-black uppercase tracking-tight flex items-center gap-1.5 animate-pulse">
                                                                <AlertCircle size={12} className="text-amber-500" />
                                                                Unassigned / No Proctor
                                                            </span>
                                                        );
                                                    })()}

                                                </div>
                                                <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 transition-colors" style={{ color: undefined }} onMouseEnter={(e) => e.currentTarget.style.color = brandColor} onMouseLeave={(e) => e.currentTarget.style.color = ''}>{exam.title}</h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 font-medium">{exam.description || 'No description provided for this examination.'}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {(() => {
                                                    const status = getExamStatus(exam.startTime, exam.endTime, brandColor);
                                                    const isLocked = status.label === 'Live' || status.label === 'Completed';
                                                    return (
                                                        <>
                                                            <button
                                                                onClick={() => navigate(`/admin/exams/${exam._id}/questions`)}
                                                                className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all text-[10px] font-bold uppercase tracking-tight"
                                                                style={{ backgroundColor: `${brandColor}15`, color: brandColor }}
                                                            >
                                                                <BookOpen size={14} /> Questions
                                                            </button>
                                                            <button
                                                                onClick={() => navigate(`/admin/exams/${exam._id}/results`)}
                                                                className="flex items-center gap-2 px-3 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl transition-all text-[10px] font-bold uppercase tracking-tight"
                                                            >
                                                                <BarChart2 size={14} /> Results
                                                            </button>
                                                            {status.label === 'Live' && (
                                                                <button
                                                                    onClick={() => setEndingExam(exam)}
                                                                    title="End Exam Now"
                                                                    className="flex items-center gap-2 px-3 py-2 bg-amber-50 text-amber-600 hover:bg-amber-100 rounded-xl transition-all text-[10px] font-bold uppercase tracking-tight"
                                                                >
                                                                    <StopCircle size={14} /> End Now
                                                                </button>
                                                            )}

                                                            <button
                                                                onClick={() => setRegisteringExam(exam)}
                                                                disabled={status.label === 'Completed'}
                                                                title={status.label === 'Completed' ? 'Cannot register candidates for completed exam' : 'Register Candidates'}
                                                                className="p-2 text-slate-400 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 hover:shadow-md active:scale-95"
                                                                onMouseEnter={(e) => {
                                                                    if (status.label !== 'Completed') {
                                                                        e.currentTarget.style.backgroundColor = `${brandColor}15`;
                                                                        e.currentTarget.style.color = brandColor;
                                                                    }
                                                                }}
                                                                onMouseLeave={(e) => {
                                                                    e.currentTarget.style.backgroundColor = '';
                                                                    e.currentTarget.style.color = '';
                                                                }}
                                                            >
                                                                <UserPlus size={18} />
                                                            </button>

                                                            <button
                                                                onClick={() => setCloningExam(exam)}
                                                                className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-xl transition-all text-[10px] font-bold uppercase tracking-tight hover:scale-105 hover:shadow-md active:scale-95"
                                                            >
                                                                <Copy size={14} />
                                                                Clone
                                                            </button>

                                                            <button
                                                                onClick={() => { setEditingExam(exam); setModalOpen(true); }}
                                                                disabled={isLocked}
                                                                title={isLocked ? `Cannot edit ${status.label.toLowerCase()} exam` : 'Edit Exam'}
                                                                className="p-2 text-slate-400 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 hover:shadow-md active:scale-95"
                                                                onMouseEnter={(e) => {
                                                                    if (!isLocked) {
                                                                        e.currentTarget.style.backgroundColor = `${brandColor}15`;
                                                                        e.currentTarget.style.color = brandColor;
                                                                    }
                                                                }}
                                                                onMouseLeave={(e) => {
                                                                    e.currentTarget.style.backgroundColor = '';
                                                                    e.currentTarget.style.color = '';
                                                                }}
                                                            >
                                                                <Edit3 size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => setDeletingExam(exam)}
                                                                disabled={isLocked}
                                                                title={isLocked ? `Cannot delete ${status.label.toLowerCase()} exam` : 'Delete Exam'}
                                                                className="p-2.5 bg-slate-50 dark:bg-slate-700/50 text-slate-400 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-900/40 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 hover:shadow-md active:scale-95"
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </>
                                                    );
                                                })()}
                                            </div>

                                        </div>

                                        <div className="flex flex-wrap items-center gap-6 pt-2">
                                            <div className="flex items-center gap-2.5">
                                                <div className="p-1.5 bg-slate-100 rounded-lg"><Trophy size={14} className="text-slate-500" /></div>
                                                <div>
                                                    <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Passing Score</p>
                                                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{exam.passPercentage}%</p>
                                                </div>
                                            </div>

                                            <div className="h-8 w-px bg-slate-100 hidden sm:block" />

                                            <div className="flex items-center gap-4">
                                                <div className={`flex items-center gap-2 transition-opacity ${exam.requireWebcam ? 'opacity-100' : 'opacity-20'}`} title="Webcam Required">
                                                    <Camera size={16} style={{ color: brandColor }} />
                                                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Camera</span>
                                                </div>
                                                <div className={`flex items-center gap-2 transition-opacity ${exam.requireMic ? 'opacity-100' : 'opacity-20'}`} title="Microphone Required">
                                                    <Mic size={16} style={{ color: brandColor }} />
                                                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Mic</span>
                                                </div>
                                                <div className={`flex items-center gap-2 transition-opacity ${exam.requireScreenShare ? 'opacity-100' : 'opacity-20'}`} title="Screen Share Required">
                                                    <Monitor size={16} style={{ color: brandColor }} />
                                                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Screen</span>
                                                </div>
                                                <div className={`flex items-center gap-2 transition-opacity ${exam.browserLock ? 'opacity-100' : 'opacity-20'}`} title="Browser Locked">
                                                    <Globe size={16} style={{ color: brandColor }} />
                                                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Lock</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>

                {/* Pagination placeholder */}
                <div className="flex flex-col items-center gap-4 pt-6">
                    <div className="flex items-center justify-center gap-3">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition-all shadow-sm"
                            style={{ borderColor: currentPage !== 1 ? brandColor : undefined, color: currentPage !== 1 ? brandColor : undefined }}
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <span className="text-sm font-bold min-w-[100px] text-center" style={{ color: brandColor }}>
                            Page {currentPage} of {Math.ceil(total / PAGE_SIZE)}
                        </span>
                        <button
                            onClick={() => setCurrentPage(p => p + 1)}
                            disabled={currentPage >= Math.ceil(total / PAGE_SIZE)}
                            className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition-all shadow-sm"
                            style={{ borderColor: currentPage < Math.ceil(total / PAGE_SIZE) ? brandColor : undefined, color: currentPage < Math.ceil(total / PAGE_SIZE) ? brandColor : undefined }}
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Showing {Math.min((currentPage - 1) * PAGE_SIZE + 1, total)} to {Math.min(currentPage * PAGE_SIZE, total)} of {total} results
                    </p>
                </div>

            </div>
        </div>
    );
};

export default AdminExamsPage;
