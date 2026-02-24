import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    ChevronLeft, Loader2, Search, User,
    CheckCircle, XCircle, AlertCircle, BarChart2,
    Calendar, Trophy, Target, Users, Eye, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const ReviewResultsModal = ({ registrationId, isOpen, onClose }) => {
    const { brandColor } = useBranding();
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isOpen && registrationId) {
            const fetchDetails = async () => {
                setLoading(true);
                try {
                    const res = await api.get(`/api/admin/registrations/${registrationId}`);
                    setDetails(res.data.data);
                } catch (err) {
                    console.error('Fetch registration details error:', err);
                } finally {
                    setLoading(false);
                }
            };
            fetchDetails();
        }
    }, [isOpen, registrationId]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-slate-200"
            >
                {/* Modal Header */}
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <div 
                            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg transition-colors"
                            style={{ backgroundColor: 'var(--primary-color)', boxShadow: `0 10px 15px -3px var(--primary-light)` }}
                        >
                            <Eye size={24} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Answer Review</h2>
                            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
                                {details ? (
                                    (() => {
                                        const totalPossible = details.answers?.reduce((acc, a) => acc + (a.question?.marks || 0), 0) || 0;
                                        const percentage = totalPossible > 0 ? ((details.score / totalPossible) * 100).toFixed(1) : 0;
                                        return `${details.candidate?.firstName} ${details.candidate?.lastName} • Score: ${details.score} / ${totalPossible} (${percentage}%) • Req: ${details.exam?.passPercentage}%`;
                                    })()
                                ) : 'Loading Details...'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-3 hover:bg-white hover:shadow-md rounded-2xl text-slate-400 hover:text-slate-600 transition-all border border-transparent hover:border-slate-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto p-8 bg-white custom-scrollbar">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <Loader2 className="animate-spin" style={{ color: 'var(--primary-color)' }} size={32} />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Retrieving Answers...</p>
                        </div>
                    ) : details ? (
                        <div className="space-y-6">
                            {details.answers?.map((answer, idx) => (
                                <div key={idx} className="bg-slate-50 rounded-3xl p-6 border border-slate-100 space-y-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span 
                                                    className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg"
                                                    style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}
                                                >
                                                    Question {idx + 1}
                                                </span>
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-white border border-slate-100 px-2.5 py-1 rounded-lg">
                                                    {answer.question.marks} Points
                                                </span>
                                            </div>
                                            <h4 className="text-base font-bold text-slate-800 leading-snug">{answer.question.text}</h4>
                                        </div>
                                        <div className={`p-2 rounded-xl ${answer.isCorrect ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                                            {answer.isCorrect ? <CheckCircle size={20} /> : <XCircle size={20} />}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {answer.question.options.map((opt, oIdx) => {
                                            const isSelected = answer.selectedOption === opt;
                                            const isCorrect = answer.question.correctAnswer === opt;

                                            let borderClass = 'border-slate-200';
                                            let bgClass = 'bg-white';
                                            let textClass = 'text-slate-600';
                                            let statusLabel = null;

                                            if (isSelected) {
                                                if (isCorrect) {
                                                    borderClass = 'border-emerald-500 ring-2 ring-emerald-500/10';
                                                    bgClass = 'bg-emerald-50';
                                                    textClass = 'text-emerald-700 font-bold';
                                                    statusLabel = 'Selected Correctly';
                                                } else {
                                                    borderClass = 'border-rose-500 ring-2 ring-rose-500/10';
                                                    bgClass = 'bg-rose-50';
                                                    textClass = 'text-rose-700 font-bold';
                                                    statusLabel = 'Wrong Answer';
                                                }
                                            } else if (isCorrect) {
                                                borderClass = 'border-emerald-200 dashed';
                                                bgClass = 'bg-emerald-50/30';
                                                textClass = 'text-emerald-600 font-medium';
                                                statusLabel = 'Correct Answer';
                                            }

                                            return (
                                                <div key={oIdx} className={`p-4 rounded-2xl border ${borderClass} ${bgClass} ${textClass} text-sm flex items-center justify-between gap-3`}>
                                                    <span>{opt}</span>
                                                    {statusLabel && <span className="text-[8px] font-black uppercase tracking-widest opacity-60">{statusLabel}</span>}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-20 text-center space-y-4">
                            <AlertCircle size={40} className="text-rose-400 mx-auto" />
                            <p className="text-slate-500 font-bold">Failed to load result details.</p>
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

const AdminExamResultsPage = () => {
    const { examId } = useParams();
    const navigate = useNavigate();
    const { brandColor } = useBranding();
    const [results, setResults] = useState([]);
    const [exam, setExam] = useState(null);
    const [totalMarks, setTotalMarks] = useState(0);
    const [passThreshold, setPassThreshold] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedReview, setSelectedReview] = useState(null);

    const fetchResults = useCallback(async () => {
        setLoading(true);
        try {
            const [resultsRes, examRes] = await Promise.all([
                api.get(`/api/admin/exams/${examId}/results`),
                api.get(`/api/admin/exams/${examId}`)
            ]);
            setResults(resultsRes.data.results);
            setExam(examRes.data.data);
            setTotalMarks(resultsRes.data.totalPossibleMarks || 0);
            setPassThreshold(resultsRes.data.passPercentage || 0);
        } catch (err) {
            console.error('Fetch results error:', err);
        } finally {
            setLoading(false);
        }
    }, [examId]);

    useEffect(() => {
        fetchResults();
    }, [fetchResults]);

    const filteredResults = useMemo(() => {
        return results.filter(reg => {
            const name = `${reg.candidate?.firstName} ${reg.candidate?.lastName}`.toLowerCase();
            const email = reg.candidate?.email?.toLowerCase() || '';
            const searchLower = search.toLowerCase();
            return name.includes(searchLower) || email.includes(searchLower);
        });
    }, [results, search]);

    const avgAchievement = useMemo(() => {
        const completed = results.filter(r => r.status === 'COMPLETED');
        if (completed.length === 0) return '0%';
        const sum = completed.reduce((acc, curr) => acc + (curr.score || 0), 0);
        return ((sum / completed.length / (totalMarks || 1)) * 100).toFixed(1) + '%';
    }, [results, totalMarks]);

    const getStatusStyle = (status) => {
        switch (status) {
            case 'COMPLETED': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
            case 'STARTED': return 'bg-blue-50 text-blue-600 border-blue-100';
            case 'CANCELLED': return 'bg-rose-50 text-rose-600 border-rose-100';
            default: return 'bg-slate-50 text-slate-500 border-slate-100';
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4">
                <Loader2 className="animate-spin" style={{ color: 'var(--primary-color)' }} size={32} />
                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Compiling Performance Data...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-8 font-sans">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/admin/exams')}
                            className="p-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl text-slate-400 hover:shadow-lg transition-all"
                            style={{ '--hover-color': 'var(--primary-color)' }}
                            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-color)'}
                            onMouseLeave={(e) => e.currentTarget.style.color = ''}
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <div>
                            <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Exam Results</h1>
                            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1 flex items-center gap-1.5">
                                <Trophy size={12} className="text-amber-500" /> {exam?.title || 'Loading Exam...'}
                            </p>
                        </div>
                    </div>

                    <div className="relative group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[var(--primary-color)] transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Filter by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-[1.25rem] pl-12 pr-6 py-3 text-sm font-medium shadow-sm outline-none focus:ring-4 focus:ring-[var(--primary-light)] transition-all w-full md:w-80 text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                        />
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[
                        { label: 'Registered', val: results.length, icon: Users, color: 'var(--primary-color)', bg: 'var(--primary-light)' },
                        { label: 'Completed', val: results.filter(r => r.status === 'COMPLETED').length, icon: CheckCircle, color: '#10b981', bg: '#ecfdf5' },
                        { label: 'Pass Threshold', val: `${passThreshold}%`, icon: Target, color: '#f59e0b', bg: '#fffbeb' },
                        { label: 'Avg Achievement', val: avgAchievement, icon: BarChart2, color: '#6366f1', bg: '#eef2ff' },
                    ].map((stat, i) => (
                        <div key={i} className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 p-5 rounded-3xl shadow-sm flex items-center gap-4">
                            <div className="p-3 rounded-2xl" style={{ backgroundColor: stat.bg, color: stat.color }}>
                                <stat.icon size={20} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{stat.label}</p>
                                <p className="text-xl font-black text-slate-800 dark:text-slate-100">{stat.val}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Results Table */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 rounded-[2rem] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto overflow-y-auto max-h-[60vh] custom-scrollbar">
                        <table className="w-full text-left">
                            <thead className="sticky top-0 z-10">
                                <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Candidate</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Score (Marks)</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Percentage</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Outcome ({passThreshold}%)</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                                {filteredResults.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-slate-400 font-medium italic">
                                            No performance data found for this examination.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredResults.map(reg => (
                                        <tr key={reg._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/40 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 transition-all group-hover:bg-[var(--primary-color)] group-hover:text-white group-hover:shadow-lg group-hover:shadow-[var(--primary-light)]">
                                                        <User size={18} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-slate-800 dark:text-slate-100">{reg.candidate?.firstName} {reg.candidate?.lastName}</p>
                                                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">{reg.candidate?.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`px-2.5 py-1 border rounded-lg text-[10px] font-black uppercase tracking-tight ${getStatusStyle(reg.status)}`}>
                                                    {reg.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center font-black text-slate-800 dark:text-slate-100">
                                                {reg.score || 0} / {totalMarks}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span 
                                                    className="px-2 py-1 rounded-lg text-sm font-black"
                                                    style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}
                                                >
                                                    {totalMarks > 0 ? ((reg.score || 0) / totalMarks * 100).toFixed(1) : 0}%
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {reg.status === 'COMPLETED' ? (
                                                    <span className={`flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight ${reg.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                                        {reg.passed ? <CheckCircle size={12} /> : <XCircle size={12} />}
                                                        {reg.passed ? 'Passed' : 'Failed'}
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest italic">Pending</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex justify-center">
                                                    <button
                                                        onClick={() => setSelectedReview(reg._id)}
                                                        disabled={reg.status !== 'COMPLETED'}
                                                        className="flex items-center gap-2 px-3 py-2 bg-slate-50 text-slate-400 hover:shadow-md transition-all text-[10px] font-bold uppercase disabled:opacity-30 disabled:cursor-not-allowed border border-transparent rounded-xl"
                                                        style={{ '--hover-bg': 'var(--primary-light)', '--hover-text': 'var(--primary-color)' }}
                                                        onMouseEnter={(e) => {
                                                            if (reg.status === 'COMPLETED') {
                                                                e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                                                                e.currentTarget.style.color = 'var(--primary-color)';
                                                                e.currentTarget.style.borderColor = 'var(--primary-light)';
                                                            }
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            e.currentTarget.style.backgroundColor = '';
                                                            e.currentTarget.style.color = '';
                                                            e.currentTarget.style.borderColor = '';
                                                        }}
                                                    >
                                                        <Eye size={14} /> Review Answers
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 rounded-3xl text-slate-400">
                    <p className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                        <AlertCircle size={14} /> Only 'COMPLETED' status sessions show final scores.
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-widest">Total: {results.length}</p>
                </div>
            </div>

            <AnimatePresence>
                {selectedReview && (
                    <ReviewResultsModal
                        registrationId={selectedReview}
                        isOpen={!!selectedReview}
                        onClose={() => setSelectedReview(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminExamResultsPage;