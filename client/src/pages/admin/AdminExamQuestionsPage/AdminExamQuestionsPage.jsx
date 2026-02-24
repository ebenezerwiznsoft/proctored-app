import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Plus, Search, Edit3, Trash2, ChevronLeft,
    X, Save, FileUp, Download, CheckCircle2,
    AlertCircle, Loader2, List, HelpCircle,
    Check, Trash
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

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

const ExamQuestionsPage = () => {
    const { brandColor } = useBranding();
    const { id: examId } = useParams();
    const navigate = useNavigate();
    const [exam, setExam] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalQuestions, setTotalQuestions] = useState(0);
    const [totalMarks, setTotalMarks] = useState(0);
    const [toast, setToast] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [importModalOpen, setImportModalOpen] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);
    const [deletingQuestion, setDeletingQuestion] = useState(null);
    const [clearAllModalOpen, setClearAllModalOpen] = useState(false);
    const [importLoading, setImportLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const status = getExamStatus(exam?.startTime, exam?.endTime, brandColor);
    const isLocked = status.label === 'Live' || status.label === 'Completed';


    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(null), 3000);
    };

    const fetchExamDetails = useCallback(async () => {
        try {
            const res = await api.get(`/api/admin/exams`);
            const found = res.data.data.find(e => e._id === examId);
            setExam(found);
        } catch (err) {
            console.error("Failed to fetch exam details:", err);
        }
    }, [examId]);

    const fetchQuestions = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get(`/api/admin/exams/${examId}/questions?page=${currentPage}&limit=10`);
            setQuestions(res.data.data);
            setTotalPages(res.data.totalPages);
            setTotalQuestions(res.data.total);
            setTotalMarks(res.data.totalMarks);
        } catch (err) {
            console.error("Failed to fetch questions:", err);
        } finally {
            setLoading(false);
        }
    }, [examId, currentPage]);

    useEffect(() => {
        fetchExamDetails();
        fetchQuestions();
    }, [fetchExamDetails, fetchQuestions]);

    const handleDeleteQuestion = async () => {
        if (!deletingQuestion) return;
        setDeleteLoading(true);
        try {
            await api.delete(`/api/admin/questions/${deletingQuestion._id}`);
            setDeletingQuestion(null);
            fetchQuestions();
            showToast('Question deleted successfully');
        } catch (err) {
            console.error("Delete failed:", err);
            showToast('Failed to delete question');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleImportSuccess = () => {
        setImportModalOpen(false);
        fetchQuestions();
        showToast('Questions imported successfully');
    };

    const handleClearAllQuestions = async () => {
        setDeleteLoading(true);
        try {
            await api.delete(`/api/admin/exams/${examId}/questions`);
            setClearAllModalOpen(false);
            fetchQuestions();
            showToast('All questions cleared successfully');
        } catch (err) {
            console.error("Clear failed:", err);
            showToast('Failed to clear all questions');
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-transparent p-1 font-sans">
            <AnimatePresence mode="wait">
                {modalOpen && (
                    <QuestionModal
                        key="question-modal"
                        question={editingQuestion}
                        examId={examId}
                        onClose={() => { setModalOpen(false); setEditingQuestion(null); }}
                        onSaved={() => { setModalOpen(false); setEditingQuestion(null); fetchQuestions(); showToast('Question saved successfully'); }}
                    />
                )}
                {importModalOpen && (
                    <ImportModal
                        key="import-modal"
                        examId={examId}
                        onClose={() => setImportModalOpen(false)}
                        onSuccess={handleImportSuccess}
                        loading={importLoading}
                        setLoading={setImportLoading}
                    />
                )}
                {deletingQuestion && (
                    <DeleteQuestionModal
                        key="delete-single-modal"
                        question={deletingQuestion}
                        loading={deleteLoading}
                        onClose={() => setDeletingQuestion(null)}
                        onConfirm={handleDeleteQuestion}
                    />
                )}
                {clearAllModalOpen && (
                    <DeleteAllModal
                        key="delete-all-modal"
                        loading={deleteLoading}
                        onClose={() => setClearAllModalOpen(false)}
                        onConfirm={handleClearAllQuestions}
                    />
                )}
                {toast && (
                    <motion.div
                        key="toast-notification"
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                        className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700"
                    >
                        <CheckCircle2 size={18} className="text-emerald-400" />
                        <span className="text-sm font-medium">{toast}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/admin/exams')}
                            className="p-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-400 hover:text-slate-600 transition-all shadow-sm"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <div>
                            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">Manage Questions</h1>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-0.5">
                                Exam: <span className="font-bold uppercase tracking-tight" style={{ color: brandColor }}>{exam?.title || 'Loading...'}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setImportModalOpen(true)}
                            disabled={isLocked}
                            title={isLocked ? `Cannot import for ${status.label.toLowerCase()} exam` : 'Import from Excel'}
                            className="flex items-center gap-2.5 px-6 py-3 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl font-bold transition-all shadow-sm group disabled:opacity-30 disabled:cursor-not-allowed"
                            style={{ borderColor: !isLocked ? brandColor : undefined }}
                        >
                            <FileUp size={18} style={{ color: !isLocked ? brandColor : undefined }} />
                            Import Excel
                        </button>
                        <button
                            onClick={() => setModalOpen(true)}
                            disabled={isLocked}
                            title={isLocked ? `Cannot add questions to ${status.label.toLowerCase()} exam` : 'Add New Question'}
                            className="flex items-center gap-2.5 px-6 py-3 text-white rounded-2xl font-bold transition-all shadow-xl shadow-slate-200 group disabled:opacity-30 disabled:cursor-not-allowed"
                            style={{ backgroundColor: !isLocked ? brandColor : undefined }}
                        >
                            <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                            Add Question
                        </button>
                    </div>

                </div>

                {/* Executive Info & Stats Card */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-[2.5rem] p-8 shadow-sm shadow-slate-200/50 flex flex-col lg:flex-row justify-between items-center gap-10">
                    <div className="flex items-center gap-6">
                        <div className="p-5 rounded-[2.2rem] border" style={{ backgroundColor: `${brandColor}10`, borderColor: `${brandColor}20` }}>
                            <List size={32} style={{ color: brandColor }} />
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Question Bank</h2>
                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Manage and refine your exam curriculum with ease.</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-center lg:justify-end items-center gap-6 w-full lg:w-auto">
                        <div className="flex gap-8 items-center">
                            <div className="flex flex-col">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1.5">Total Questions</span>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-black text-slate-900 dark:text-slate-100 italic">{totalQuestions}</span>
                                    <span className="text-xs font-bold text-slate-400">items</span>
                                </div>
                            </div>

                            <div className="h-10 w-px bg-slate-200" />

                            <div className="flex flex-col">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1.5">Maximum Score</span>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-black italic" style={{ color: brandColor }}>{totalMarks}</span>
                                    <span className="text-xs font-bold" style={{ color: brandColor }}>pts</span>
                                </div>
                            </div>
                        </div>

                        <div className="h-12 w-px bg-slate-100 hidden sm:block mx-2" />

                        <button
                            onClick={() => setClearAllModalOpen(true)}
                            disabled={totalQuestions === 0 || isLocked}
                            title={isLocked ? `Cannot clear questions from ${status.label.toLowerCase()} exam` : 'Clear All Questions'}
                            className="flex items-center gap-2.5 px-6 py-4 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 rounded-2xl transition-all duration-300 font-bold text-xs disabled:opacity-30 disabled:cursor-not-allowed group/clear"
                        >
                            <Trash size={16} className="group-hover/clear:rotate-12 transition-transform" />
                            Clear All
                        </button>
                    </div>
                </div>

                {isLocked && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-700 shadow-sm"
                    >
                        <AlertCircle size={20} className="text-amber-500" />
                        <div className="text-sm font-medium">
                            This exam is currently <span className="font-bold border-b-2 border-amber-400">{status.label}</span>.
                            The question bank is locked to maintain session integrity and data accuracy.
                        </div>
                    </motion.div>
                )}


                {/* Questions List */}
                <div className="space-y-4">
                    {loading ? (
                        <div className="py-20 text-center space-y-4">
                            <Loader2 size={40} className="animate-spin mx-auto" style={{ color: brandColor }} />
                            <p className="text-sm font-bold text-slate-400 animate-pulse">Loading exam questions...</p>
                        </div>
                    ) : questions.length === 0 ? (
                        <div className="py-20 bg-white rounded-3xl border border-slate-200/60 border-dashed text-center">
                            <div className="p-4 bg-slate-50 rounded-full w-fit mx-auto mb-4 text-slate-300">
                                <HelpCircle size={48} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-700">No Questions Yet</h3>
                            <p className="text-slate-400 text-sm max-w-xs mx-auto mt-2">Start by adding questions manually or uploading an Excel file.</p>
                        </div>
                    ) : (
                        questions.map((q, idx) => (
                            <motion.div
                                key={q._id}
                                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-3xl p-6 shadow-sm group hover:border-blue-100 hover:shadow-xl transition-all"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 space-y-4">
                                        <div className="flex items-center gap-3">
                                            <span
                                                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm border"
                                                style={{ backgroundColor: `${brandColor}10`, color: brandColor, borderColor: `${brandColor}20` }}
                                            >
                                                {(currentPage - 1) * 10 + idx + 1}
                                            </span>
                                            <span
                                                className="px-2.5 py-0.5 border rounded-lg text-[10px] font-bold uppercase tracking-tight"
                                                style={{ backgroundColor: `${brandColor}10`, color: brandColor, borderColor: `${brandColor}20` }}
                                            >
                                                {q.type}
                                            </span>
                                            <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg text-[10px] font-bold uppercase tracking-tight">
                                                {q.marks} Marks
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-snug">{q.text}</h3>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {q.options.map((opt, oIdx) => (
                                                <div
                                                    key={oIdx}
                                                    className={`flex items-center gap-3 p-3 rounded-xl border text-sm font-medium transition-all ${opt === q.correctAnswer
                                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-700 dark:text-emerald-300'
                                                        : 'bg-slate-50 dark:bg-slate-700/50 border-slate-100 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                                                        }`}
                                                >
                                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${opt === q.correctAnswer ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                                                        }`}>
                                                        {String.fromCharCode(65 + oIdx)}
                                                    </div>
                                                    {opt}
                                                    {opt === q.correctAnswer && <Check size={14} className="ml-auto" />}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <button
                                            onClick={() => { setEditingQuestion(q); setModalOpen(true); }}
                                            disabled={isLocked}
                                            title={isLocked ? `Cannot edit question in ${status.label.toLowerCase()} exam` : 'Edit'}
                                            className="p-3 bg-slate-50 text-slate-400 hover:text-white rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                            onMouseEnter={(e) => { if (!isLocked) e.currentTarget.style.backgroundColor = brandColor; }}
                                            onMouseLeave={(e) => { if (!isLocked) e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                                        >
                                            <Edit3 size={18} />
                                        </button>
                                        <button
                                            onClick={() => setDeletingQuestion(q)}
                                            disabled={isLocked}
                                            title={isLocked ? `Cannot delete question in ${status.label.toLowerCase()} exam` : 'Delete'}
                                            className="p-3 bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>

                                </div>
                            </motion.div>
                        ))
                    )}
                </div>

                {/* Pagination Controls */}
                {!loading && totalPages > 1 && (
                    <div className="flex items-center justify-between bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-[2rem] p-4 shadow-sm">
                        <button
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl font-bold transition-all text-sm border"
                            style={{ borderColor: currentPage !== 1 ? brandColor : '#e2e8f0', color: currentPage !== 1 ? brandColor : '#64748b' }}
                        >
                            <ChevronLeft size={18} /> Previous
                        </button>

                        <div className="flex items-center gap-2">
                            <div className="px-4 py-2 rounded-xl font-bold text-sm border" style={{ backgroundColor: `${brandColor}10`, color: brandColor, borderColor: `${brandColor}20` }}>
                                Page {currentPage} of {totalPages}
                            </div>
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">
                                {totalQuestions} Questions Total
                            </div>
                        </div>

                        <button
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl font-bold transition-all text-sm border"
                            style={{ borderColor: currentPage !== totalPages ? brandColor : '#e2e8f0', color: currentPage !== totalPages ? brandColor : '#64748b' }}
                        >
                            Next <ChevronLeft size={18} className="rotate-180" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

const QuestionModal = ({ question, examId, onClose, onSaved }) => {
    const { brandColor } = useBranding();
    const [formData, setFormData] = useState(question || {
        text: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        marks: 1,
        type: 'MCQ'
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.correctAnswer) return setError('Please select the correct answer');

        setLoading(true);
        try {
            if (question) {
                await api.put(`/api/admin/questions/${question._id}`, formData);
            } else {
                await api.post(`/api/admin/exams/${examId}/questions`, formData);
            }
            onSaved();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save question');
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm shadow-inner" onClick={onClose} />
            <motion.div
                className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-8 max-h-[90vh] overflow-y-auto"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            >
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{question ? 'Edit Question' : 'Add New Question'}</h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-all text-slate-400 hover:text-slate-600"><X /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Question Text</label>
                        <textarea
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-sm outline-none transition-all min-h-[100px]"
                            style={{
                                borderColor: formData.text ? brandColor : undefined,
                                boxShadow: formData.text ? `0 0 0 4px ${brandColor}10` : undefined
                            }}
                            value={formData.text}
                            onChange={e => setFormData({ ...formData, text: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Type</label>
                            <select
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-sm outline-none appearance-none"
                                value={formData.type}
                                onChange={e => {
                                    const newType = e.target.value;
                                    setFormData({
                                        ...formData,
                                        type: newType,
                                        options: newType === 'TRUE_FALSE' ? ['True', 'False'] : ['', '', '', ''],
                                        correctAnswer: newType === 'TRUE_FALSE' ? 'True' : '',
                                    });
                                }}
                            >
                                <option value="MCQ">Multiple Choice (MCQ)</option>
                                <option value="TRUE_FALSE">True / False</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Marks</label>
                            <input
                                type="number"
                                min="1"
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-sm outline-none"
                                value={formData.marks}
                                onChange={e => setFormData({ ...formData, marks: parseInt(e.target.value) })}
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Options & Correct Answer</label>
                        {formData.type === 'TRUE_FALSE' ? (
                            <div className="grid grid-cols-2 gap-4">
                                {['True', 'False'].map((val) => (
                                    <button
                                        key={val}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, correctAnswer: val })}
                                        className={`p-4 rounded-2xl border-2 font-bold transition-all flex items-center justify-center gap-3`}
                                        style={{
                                            backgroundColor: formData.correctAnswer === val ? `${brandColor}10` : '#f8fafc',
                                            borderColor: formData.correctAnswer === val ? brandColor : '#f1f5f9',
                                            color: formData.correctAnswer === val ? brandColor : '#94a3b8',
                                            boxShadow: formData.correctAnswer === val ? `0 10px 15px -3px ${brandColor}33` : undefined
                                        }}
                                    >
                                        <div
                                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center`}
                                            style={{ backgroundColor: formData.correctAnswer === val ? brandColor : 'transparent', borderColor: formData.correctAnswer === val ? brandColor : '#e2e8f0', color: 'white' }}
                                        >
                                            {formData.correctAnswer === val && <Check size={12} />}
                                        </div>
                                        {val}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {formData.options.map((opt, idx) => (
                                    <div key={idx} className="relative group">
                                        <input
                                            required
                                            placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                                            className={`w-full bg-slate-50 border rounded-2xl py-3 pl-4 pr-12 text-sm outline-none transition-all`}
                                            style={{
                                                borderColor: formData.correctAnswer === opt && opt !== "" ? brandColor : '#e2e8f0',
                                                boxShadow: formData.correctAnswer === opt && opt !== "" ? `0 0 0 4px ${brandColor}10` : undefined
                                            }}
                                            value={opt}
                                            onChange={e => {
                                                const newOpts = [...formData.options];
                                                newOpts[idx] = e.target.value;
                                                setFormData({ ...formData, options: newOpts });
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, correctAnswer: opt })}
                                            className={`absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center transition-all`}
                                            style={{
                                                backgroundColor: formData.correctAnswer === opt && opt !== "" ? brandColor : '#e2e8f0',
                                                color: formData.correctAnswer === opt && opt !== "" ? 'white' : '#94a3b8',
                                                boxShadow: formData.correctAnswer === opt && opt !== "" ? `0 10px 15px -3px ${brandColor}33` : undefined
                                            }}
                                        >
                                            <Check size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {error && (
                        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600">
                            <AlertCircle size={18} />
                            <p className="text-sm font-bold">{error}</p>
                        </div>
                    )}

                    <div className="flex items-center gap-3 pt-4">
                        <button
                            type="button" onClick={onClose} disabled={loading}
                            className="flex-1 px-6 py-3 border border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit" disabled={loading}
                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 text-white rounded-2xl font-bold transition-all shadow-xl shadow-slate-200 disabled:opacity-50"
                            style={{ backgroundColor: brandColor }}
                        >
                            {loading ? <Loader2 className="animate-spin" size={20} /> : <><Save size={20} /> Save Question</>}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};

const ImportModal = ({ examId, onClose, onSuccess, loading, setLoading }) => {
    const { brandColor } = useBranding();
    const [file, setFile] = useState(null);
    const [error, setError] = useState('');

    const handleImport = async () => {
        if (!file) return setError('Please select an Excel file');

        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            await api.post(`/api/admin/exams/${examId}/import-questions`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to import questions');
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
            <motion.div
                className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            >
                <div className="flex flex-col items-center text-center">
                    <div className="w-16 h-16 rounded-3xl flex items-center justify-center mb-6 shadow-sm" style={{ backgroundColor: `${brandColor}10`, color: brandColor }}>
                        <FileUp size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900">Import Questions</h2>
                    <p className="text-sm text-slate-500 mt-2 font-medium">Upload an Excel file (.xlsx or .xls) to bulk add questions to this exam.</p>
                </div>

                <div className="mt-8 space-y-4">
                    <div
                        className={`border-2 border-dashed rounded-3xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-all`}
                        style={{
                            backgroundColor: file ? `${brandColor}05` : '#f8fafc',
                            borderColor: file ? brandColor : '#e2e8f0'
                        }}
                        onClick={() => document.getElementById('excel-upload').click()}
                    >
                        <input
                            id="excel-upload"
                            type="file"
                            className="hidden"
                            accept=".xlsx, .xls"
                            onChange={e => setFile(e.target.files[0])}
                        />
                        <div className="p-3 bg-white rounded-2xl shadow-sm">
                            <Download size={24} style={{ color: file ? brandColor : '#94a3b8' }} />
                        </div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-loose">
                            {file ? file.name : 'Select Excel File'}
                        </p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl text-[11px] text-slate-400 font-medium leading-relaxed">
                        <p className="font-bold text-slate-600 mb-1">Expected Format:</p>
                        Columns: Question, Option A, Option B, Option C, Option D, Correct Answer, Marks
                    </div>

                    {error && (
                        <div className="p-4 bg-rose-50 rounded-2xl flex items-center gap-3 text-rose-600 text-xs font-bold">
                            <AlertCircle size={14} />
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 pt-4">
                        <button
                            onClick={onClose} disabled={loading}
                            className="px-4 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all text-sm"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleImport} disabled={loading || !file}
                            className="flex items-center justify-center gap-2 px-4 py-3 text-white rounded-2xl font-bold transition-all shadow-lg text-sm disabled:opacity-50"
                            style={{
                                backgroundColor: file ? brandColor : '#e2e8f0',
                                boxShadow: file ? `0 10px 15px -3px ${brandColor}33` : undefined
                            }}
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : 'Start Import'}
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
};

const DeleteQuestionModal = ({ question, onClose, onConfirm, loading }) => {
    return (
        <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
            <motion.div
                className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl p-8 overflow-hidden"
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
            >
                <div className="absolute top-0 left-0 w-full h-2 bg-rose-500" />

                <div className="flex flex-col items-center text-center">
                    <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center mb-6 shadow-sm border border-rose-100">
                        <Trash2 size={32} className="text-rose-600" />
                    </div>

                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Delete Question?</h2>
                    <p className="text-sm text-slate-500 mt-3 font-medium leading-relaxed">
                        Are you sure you want to remove this question? This action cannot be undone and will affect the total exam marks.
                    </p>

                    <div className="mt-6 p-4 bg-slate-50 rounded-2xl w-full border border-slate-100 italic text-slate-600 text-xs">
                        "{question.text.length > 100 ? question.text.substring(0, 100) + '...' : question.text}"
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold transition-all text-sm disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 px-6 py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-rose-200 text-sm disabled:opacity-50"
                    >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : 'Yes, Delete'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const DeleteAllModal = ({ onClose, onConfirm, loading }) => {
    return (
        <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
            <motion.div
                className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl p-8 overflow-hidden"
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
            >
                <div className="absolute top-0 left-0 w-full h-2 bg-rose-600" />

                <div className="flex flex-col items-center text-center">
                    <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center mb-6 shadow-sm border border-rose-100">
                        <AlertCircle size={32} className="text-rose-600" />
                    </div>

                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Clear All Questions?</h2>
                    <p className="text-sm text-slate-500 mt-3 font-medium leading-relaxed">
                        This will permanently remove **ALL** questions from this exam. This action is irreversible. Are you absolutely sure?
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold transition-all text-sm disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 px-6 py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-rose-200 text-sm disabled:opacity-50"
                    >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : 'Yes, Delete All'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

export default ExamQuestionsPage;
