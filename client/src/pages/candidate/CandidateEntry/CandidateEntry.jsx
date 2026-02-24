import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Loader2, AlertCircle, Clock,
    Calendar, CheckCircle2, ChevronRight, LogOut,
    CheckCircle
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { useBranding } from '../../../context/BrandingContext';

const CandidateEntry = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout } = useAuth();
    const { brandColor } = useBranding(); // Access global branding
    const [loading, setLoading] = useState(true);
    const [examData, setExamData] = useState(null);
    const [message, setMessage] = useState('');
    const [timeLeft, setTimeLeft] = useState(null);
    const [isAutoEnabled, setIsAutoEnabled] = useState(false);

    const isSubmitted = location.state?.submitted;

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const formatTimeLeft = (seconds) => {
        if (seconds <= 0) return "00:00:00";
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
    };

    useEffect(() => {
        let interval;
        if (examData?.registration?.exam?.startTime && !examData.isLive && !isAutoEnabled) {
            const calculateTime = () => {
                const now = new Date();
                const start = new Date(examData.registration.exam.startTime);
                const diff = Math.floor((start - now) / 1000);

                if (diff <= 0) {
                    setTimeLeft(0);
                    setIsAutoEnabled(true);
                    clearInterval(interval);
                } else {
                    setTimeLeft(diff);
                }
            };

            calculateTime();
            interval = setInterval(calculateTime, 1000);
        }
        return () => clearInterval(interval);
    }, [examData, isAutoEnabled]);

    useEffect(() => {
        const checkActiveExam = async () => {
            try {
                const res = await api.get('/api/candidate/active-exam');
                if (res.data.active) {
                    setExamData(res.data);
                } else {
                    setMessage(res.data.message);
                }
            } catch (err) {
                console.error("Auto-entry check failed:", err);
                setMessage("Failed to load your exam schedule. Please try logging in again.");
            } finally {
                setLoading(false);
            }
        };
        checkActiveExam();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 size={40} className="animate-spin" style={{ color: 'var(--primary-color)' }} />
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-xs animate-pulse">
                        Analyzing Scheduled Sessions...
                    </p>
                </div>
            </div>
        );
    }

    if (isSubmitted) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-md w-full bg-white rounded-[3rem] p-12 shadow-2xl shadow-emerald-500/10 border border-emerald-50 transition-all"
                >
                    <div className="w-24 h-24 bg-emerald-500 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-xl shadow-emerald-500/20">
                        <CheckCircle size={40} className="text-white" />
                    </div>
                    <h1 className="text-3xl font-black text-slate-900 mb-4">Submission Successful!</h1>
                    <p className="text-slate-500 font-medium mb-10 leading-relaxed">
                        Your answers have been securely encrypted and submitted. You can safely close this window now.
                    </p>
                    <div className="space-y-4">
                        <button
                            onClick={handleLogout}
                            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-800 transition-all"
                        >
                            Logout
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    const isButtonActive = examData?.isLive || isAutoEnabled;

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
            <div className="max-w-2xl w-full">
                {examData ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden"
                    >
                        <div className="p-10">
                            <div className="flex items-center justify-between mb-6">
                                <span 
                                    className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest"
                                    style={isButtonActive 
                                        ? { backgroundColor: '#ecfdf5', color: '#10b981' } 
                                        : { backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }
                                    }
                                >
                                    {isButtonActive ? 'Live Exam Detected' : 'Upcoming Session'}
                                </span>
                                {!isButtonActive && timeLeft !== null && (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 rounded-2xl shadow-xl shadow-slate-200">
                                        <Clock size={14} className="text-amber-400 animate-pulse" />
                                        <span className="text-xs font-black text-white font-mono tracking-wider">
                                            {formatTimeLeft(timeLeft)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <h1 className="text-3xl font-black text-slate-900 mb-2">{examData.registration.exam.title}</h1>
                            <p className="text-slate-500 font-medium mb-8 leading-relaxed">
                                {isButtonActive
                                    ? "Verification complete. Your session is ready to begin. Please enter the room to proceed."
                                    : "You are registered for this session. The room will open automatically as soon as the timer reaches zero."
                                }
                            </p>

                            <div className="grid grid-cols-2 gap-4 mb-8">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Duration</p>
                                    <p className="text-sm font-bold text-slate-700">{examData.registration.exam.duration} Minutes</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Start Time</p>
                                    <p className="text-sm font-bold text-slate-700">
                                        {new Date(examData.registration.exam.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => navigate(`/candidate/procedure/${examData.registration._id}`)}
                                disabled={!isButtonActive}
                                className={`w-full py-5 rounded-[1.5rem] font-black uppercase tracking-widest text-sm flex items-center justify-center gap-3 transition-all`}
                                style={isButtonActive ? { 
                                    backgroundColor: 'var(--primary-color)', 
                                    color: 'white',
                                    boxShadow: `0 10px 15px -3px var(--primary-light)`
                                } : {
                                    backgroundColor: '#f1f5f9',
                                    color: '#94a3b8'
                                }}
                                onMouseEnter={(e) => {
                                    if (isButtonActive) e.currentTarget.style.filter = 'brightness(1.1)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.filter = '';
                                }}
                            >
                                {isButtonActive ? (
                                    <>
                                        Enter Examination Room
                                        <ChevronRight size={18} />
                                    </>
                                ) : (
                                    <>
                                        Waiting for Start Time...
                                        <Clock size={16} />
                                    </>
                                )}
                            </button>

                            {!isButtonActive && (
                                <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-4">
                                    The "Enter Room" button will activate automatically.
                                </p>
                            )}
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-center space-y-6"
                    >
                        <div className="w-20 h-20 bg-slate-200 rounded-3xl flex items-center justify-center mx-auto mb-8">
                            <Calendar size={32} className="text-slate-400" />
                        </div>
                        <h2 className="text-2xl font-black text-slate-800">Relax, nothing's happening right now.</h2>
                        <p className="text-slate-500 max-w-sm mx-auto leading-relaxed">
                            {message || "We couldn't find any active or upcoming exams registered to your account."}
                        </p>
                        <div className="pt-8 flex items-center justify-center gap-4">
                            <button
                                onClick={() => window.location.reload()}
                                className="px-8 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 shadow-sm transition-all"
                            >
                                Re-check Schedule
                            </button>
                            <button
                                onClick={handleLogout}
                                className="px-8 py-3 bg-slate-900 rounded-xl text-xs font-black uppercase tracking-widest text-white hover:bg-slate-800 shadow-lg shadow-slate-200 transition-all flex items-center gap-2"
                            >
                                <LogOut size={14} />
                                Logout
                            </button>
                        </div>
                    </motion.div>
                )}
            </div>
        </div>
    );
};

export default CandidateEntry;