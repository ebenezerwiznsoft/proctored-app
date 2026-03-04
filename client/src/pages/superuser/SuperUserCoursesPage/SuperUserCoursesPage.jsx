import React, { useState, useEffect, useCallback } from 'react';
import {
    Plus, Edit3, Loader2, Calendar, Trash2,
    ChevronLeft, ChevronRight, Search, X, Save, Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 5;

// ── Course Modal (Create & Edit) ──────────────────────────────────────────────
const CourseModal = ({ course, onClose, onSaved }) => {
    const { brandColor } = useBranding();
    const isEdit = !!course;
    const [formData, setFormData] = useState({
        title: course?.title || '',
        description: course?.description || ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (isEdit) {
                await api.put(`/api/admin/courses/${course._id}`, formData);
            } else {
                await api.post('/api/admin/courses', formData);
            }
            onSaved();
        } catch (err) {
            setError(err.response?.data?.message || `Failed to ${isEdit ? 'update' : 'create'} course`);
        } finally {
            setLoading(false);
        }
    };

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
                className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
                initial={{ opacity: 0, y: 40, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 30, scale: 0.97 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="h-1.5 w-full" style={{ backgroundColor: brandColor }} />
                <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${brandColor}15` }}>
                            {isEdit ? (
                                <Edit3 className="w-4 h-4" style={{ color: brandColor }} />
                            ) : (
                                <Plus className="w-4 h-4" style={{ color: brandColor }} />
                            )}
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-slate-800">{isEdit ? 'Edit Course' : 'Create Course'}</h2>
                            <p className="text-xs text-slate-400 mt-0.5">{isEdit ? 'Update course information' : 'Add a new subject to the curriculum'}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all">
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
                    {error && (
                        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                            <X size={14} className="shrink-0" /> {error}
                        </div>
                    )}
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Course Title</label>
                        <input
                            type="text"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm focus:ring-4 focus:ring-slate-500/5 focus:border-slate-500 transition-all outline-none"
                            placeholder="e.g. Advanced Mathematics"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Description</label>
                        <textarea
                            rows={3}
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm focus:ring-4 focus:ring-slate-500/5 focus:border-slate-500 transition-all outline-none resize-none"
                            placeholder="Provide a brief overview of the course content"
                        />
                    </div>
                    <div className="flex items-center justify-end gap-3 pt-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-bold text-slate-400 hover:text-slate-600 transition-all">Cancel</button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 px-6 py-2.5 text-white text-sm font-bold rounded-xl transition-all shadow-xl disabled:opacity-50"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 10px 15px -3px ${brandColor}33`
                            }}
                        >
                            {loading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                            {isEdit ? 'Update Course' : 'Create Course'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};

// ── Delete Confirmation Modal ──────────────────────────────────────────────
const DeleteConfirmModal = ({ course, onClose, onConfirm, loading }) => {
    const [confirmName, setConfirmName] = useState('');
    const isMatch = confirmName === course.title;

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
                className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex flex-col items-center text-center">
                    <div className="w-12 h-12 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mb-4">
                        <Trash2 size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Delete Course?</h3>
                    <p className="text-sm text-slate-500 mt-2">
                        Are you sure you want to delete <span className="font-semibold text-slate-800">"{course.title}"</span>? This action cannot be undone.
                    </p>

                    <div className="w-full mt-6 space-y-2 text-left">
                        <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                            Type the course name to confirm
                        </label>
                        <input
                            type="text"
                            placeholder={course.title}
                            value={confirmName}
                            onChange={(e) => setConfirmName(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl py-2.5 px-4 text-sm focus:ring-4 focus:ring-red-500/10 focus:border-red-500 focus:bg-white dark:focus:bg-slate-800 transition-all outline-none text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-8">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-xl transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading || !isMatch}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all shadow-lg shadow-red-200 dark:shadow-red-900/20 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : 'Delete Course'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ── Clone Exams Confirmation Modal ────────────────────────────────────────────
const CloneExamsModal = ({ course, onClose, onConfirm, loading }) => {
    const { brandColor } = useBranding();
    const examsCount = course?.examinations?.length || 0;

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
                className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 border border-slate-100 dark:border-slate-700"
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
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
                            Clone all exams for this course?
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            This will create draft copies of all{" "}
                            <span className="font-semibold">
                                {examsCount} existing {examsCount === 1 ? 'exam' : 'exams'}
                            </span>{" "}
                            under <span className="font-semibold text-slate-800 dark:text-slate-100">"{course.title}"</span>.
                            The cloned exams will have the same questions and settings but no schedule times.
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                    <span className="uppercase tracking-widest font-black">
                        Action: <span className="text-slate-600 dark:text-slate-300">Bulk Clone Exams</span>
                    </span>
                    <span className="font-semibold">
                        {examsCount} {examsCount === 1 ? 'exam' : 'exams'}
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-7">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-xl transition-all shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                        style={{
                            backgroundColor: brandColor,
                            boxShadow: `0 12px 20px -6px ${brandColor}40`
                        }}
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />}
                        {loading ? 'Cloning...' : 'Clone Exams'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ── Main Page ───────────────────────────────────────────────────────────────
const SuperUserCoursesPage = () => {
    const { brandColor } = useBranding();
    const [courses, setCourses] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [filters, setFilters] = useState({ date: '' });

    // Modal state
    const [courseModalOpen, setCourseModalOpen] = useState(false);
    const [editingCourse, setEditingCourse] = useState(null);
    const [deletingCourse, setDeletingCourse] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const [cloningCourse, setCloningCourse] = useState(null);
    const [cloneLoading, setCloneLoading] = useState(false);

    // Toast state
    const [toast, setToast] = useState(null);

    const showToast = (message) => {
        setToast(message);
        setTimeout(() => setToast(null), 3000);
    };

    // ── Fetch ────────────────────────────────────────────────────────────────
    const fetchCourses = useCallback(async (page, searchTerm, activeFilters) => {
        setLoading(true);
        try {
            const res = await api.get('/api/admin/courses', {
                params: { page, limit: PAGE_SIZE, search: searchTerm, ...activeFilters },
            });
            setCourses(res.data.data);
            setTotal(res.data.total);
            setTotalPages(res.data.totalPages);
        } catch {
            console.error('Failed to load courses');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCourses(currentPage, search, filters);
    }, [currentPage, search, filters, fetchCourses]);

    // Debounce search
    useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput);
            setCurrentPage(1);
        }, 400);
        return () => clearTimeout(t);
    }, [searchInput]);

    const handleSaved = () => {
        setCourseModalOpen(false);
        setEditingCourse(null);
        fetchCourses(currentPage, search, filters);
        showToast(editingCourse ? 'Course updated!' : 'Course created!');
    };

    const handleDelete = async () => {
        if (!deletingCourse) return;
        setDeleteLoading(true);
        try {
            await api.delete(`/api/admin/courses/${deletingCourse._id}`);
            setDeletingCourse(null);
            fetchCourses(currentPage, search, filters);
            showToast('Course deleted successfully');
        } catch (err) {
            console.error('Failed to delete course');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleCloneExams = async () => {
        if (!cloningCourse) return;
        setCloneLoading(true);
        try {
            const res = await api.post(`/api/admin/courses/${cloningCourse._id}/clone-exams`);
            const clonedCount = res.data?.clonedCount ?? 0;
            await fetchCourses(currentPage, search, filters);
            setCloningCourse(null);
            if (clonedCount > 0) {
                const label = clonedCount === 1 ? 'exam' : 'exams';
                showToast(`Cloned ${clonedCount} ${label} for "${cloningCourse.title}"`);
            } else {
                showToast('No exams to clone for this course');
            }
        } catch (err) {
            console.error('Failed to clone exams', err);
            showToast(err.response?.data?.message || 'Failed to clone exams');
        } finally {
            setCloneLoading(false);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setCurrentPage(1);
    };

    const clearFilters = () => {
        setSearchInput('');
        setSearch('');
        setFilters({ date: '' });
        setCurrentPage(1);
    };

    const hasActiveFilters = search || filters.date;

    return (
        <div className="min-h-screen bg-transparent p-1 font-sans mt-8">

            {/* ── Modals ── */}
            <AnimatePresence>
                {(courseModalOpen || editingCourse) && (
                    <CourseModal
                        course={editingCourse}
                        onClose={() => { setCourseModalOpen(false); setEditingCourse(null); }}
                        onSaved={handleSaved}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {deletingCourse && (
                    <DeleteConfirmModal
                        course={deletingCourse}
                        loading={deleteLoading}
                        onClose={() => setDeletingCourse(null)}
                        onConfirm={handleDelete}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {cloningCourse && (
                    <CloneExamsModal
                        course={cloningCourse}
                        loading={cloneLoading}
                        onClose={() => !cloneLoading && setCloningCourse(null)}
                        onConfirm={handleCloneExams}
                    />
                )}
            </AnimatePresence>

            {/* ── Toast ── */}
            <AnimatePresence>
                {toast && (
                    <motion.div
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                        className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700 font-bold"
                    >
                        <Save size={18} className="text-emerald-400" />
                        <span className="text-sm">{toast}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="max-w-6xl mx-auto space-y-8 pb-20">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div
                            className="p-3 rounded-2xl shadow-lg"
                            style={{
                                backgroundColor: brandColor,
                                boxShadow: `0 10px 15px -3px ${brandColor}33`
                            }}
                        >
                            <Calendar className="text-white w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">Courses</h1>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-0.5">
                                Total <span className="font-bold text-slate-800 dark:text-slate-200">{total}</span> subjects configured
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => setCourseModalOpen(true)}
                        className="flex items-center gap-2.5 px-6 py-3 text-white rounded-2xl font-bold transition-all shadow-xl group"
                        style={{
                            backgroundColor: brandColor,
                            boxShadow: `0 10px 15px -3px ${brandColor}33`
                        }}
                    >
                        <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                        Add Course
                    </button>
                </div>

                {/* ── Filter Bar ── */}
                <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-200/60 dark:border-slate-700 p-6 shadow-sm space-y-6">
                    <div className="flex flex-col lg:flex-row gap-4 items-center">
                        {/* Search Input */}
                        <div className="relative group flex-1 w-full">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-slate-600 transition-colors" size={18} />
                            <input
                                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3 text-sm font-medium outline-none focus:ring-4 focus:ring-slate-500/5 focus:border-slate-500/30 transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                                placeholder="Find courses by title..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                            />
                            {searchInput && (
                                <button onClick={() => setSearchInput('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        {/* Date Picker */}
                        <div className="flex items-center gap-3 w-full lg:w-auto bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-2">
                            <span className="text-[10px] font-black text-slate-400 dark:text-slate-400 uppercase tracking-widest">Added Date</span>
                            <input
                                type="date"
                                className="bg-transparent border-none text-xs font-bold text-slate-600 dark:text-slate-300 outline-none"
                                value={filters.date}
                                onChange={(e) => handleFilterChange('date', e.target.value)}
                            />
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

                {/* ── Table Card ── */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 rounded-[2.5rem] shadow-sm overflow-hidden pb-4">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-700/50 text-slate-400 dark:text-slate-400 text-[10px] uppercase tracking-[0.2em] font-black border-b border-slate-100 dark:border-slate-700">
                                    <th className="px-8 py-5">#</th>
                                    <th className="px-8 py-5">Subject Details</th>
                                    <th className="px-8 py-5 text-center">Exams</th>
                                    <th className="px-8 py-5">Added On</th>
                                    <th className="px-8 py-5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-8 py-20 text-center">
                                            <div className="inline-flex items-center gap-2 text-slate-400 font-bold italic animate-pulse">
                                                <Loader2 className="animate-spin" size={20} /> Loading subjects...
                                            </div>
                                        </td>
                                    </tr>
                                ) : courses.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-8 py-20 text-center text-slate-400 font-bold italic">
                                            {hasActiveFilters ? "No courses match your criteria..." : "No subjects configured yet."}
                                        </td>
                                    </tr>
                                ) : (
                                    courses.map((course, idx) => (
                                        <tr key={course._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/50 transition-colors group">
                                            <td className="px-8 py-6 text-xs text-slate-300 font-black tracking-widest">
                                                {((currentPage - 1) * PAGE_SIZE + idx + 1).toString().padStart(2, '0')}
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="space-y-1">
                                                    <p className="font-extrabold text-slate-800 dark:text-slate-100 text-base group-hover:text-slate-900 dark:group-hover:text-white transition-colors">{course.title}</p>
                                                    <p className="text-xs text-slate-400 dark:text-slate-500 font-medium truncate max-w-sm">{course.description}</p>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-center">
                                                <span className="inline-flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-black rounded-lg w-8 h-8 text-[10px]">
                                                    {course.examinations?.length || 0}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-bold text-xs bg-slate-50 dark:bg-slate-700/50 w-fit px-3 py-1.5 rounded-full border border-slate-100 dark:border-slate-600">
                                                    <Calendar size={12} className="text-slate-400 dark:text-slate-500" />
                                                    {new Date(course.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <div className="flex justify-end gap-3 translate-x-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                                                    <button
                                                        onClick={() => setCloningCourse(course)}
                                                        disabled={!course.examinations || course.examinations.length === 0}
                                                        className="px-3 h-10 inline-flex items-center justify-center gap-1.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm hover:scale-105 active:scale-95"
                                                        title={(!course.examinations || course.examinations.length === 0) ? 'No exams to clone' : 'Clone all exams under this course'}
                                                    >
                                                        <Copy size={14} />
                                                        Clone Exams
                                                    </button>
                                                    <button
                                                        onClick={() => setEditingCourse(course)}
                                                        className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-500 hover:text-slate-800 hover:border-slate-800 dark:hover:border-slate-400 dark:hover:text-white rounded-xl transition-all shadow-sm hover:scale-105 active:scale-95"
                                                    >
                                                        <Edit3 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => setDeletingCourse(course)}
                                                        className="w-10 h-10 flex items-center justify-center bg-rose-50 dark:bg-rose-900/30 border border-rose-100 dark:border-rose-900/50 text-rose-400 hover:bg-rose-500 hover:text-white hover:border-rose-500 dark:hover:border-rose-500 rounded-xl transition-all shadow-sm hover:scale-105 active:scale-95"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {!loading && totalPages > 1 && (
                        <div className="px-8 py-6 flex items-center justify-between border-t border-slate-50 dark:border-slate-700 mt-4">
                            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">Page {currentPage} of {totalPages}</span>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-700 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-30 transition-all"
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <div className="flex items-center gap-1.5 px-3">
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                        <button
                                            key={p}
                                            onClick={() => setCurrentPage(p)}
                                            className={`w-8 h-8 rounded-lg text-[10px] font-black transition-all shadow-lg`}
                                            style={{
                                                backgroundColor: p === currentPage ? brandColor : 'transparent',
                                                color: p === currentPage ? 'white' : '#94a3b8', // slate-400 fallback
                                            }}
                                        >
                                            {p}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-700 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-30 transition-all"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SuperUserCoursesPage;
