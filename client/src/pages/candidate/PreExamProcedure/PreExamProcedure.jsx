import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Camera, Mic, Shield, CheckCircle2,
    AlertTriangle, Loader2, Play, Info, Monitor
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PreExamProcedure = () => {
    const { registrationId } = useParams();
    const navigate = useNavigate();
    const { brandColor } = useBranding(); // Access global branding
    const [registration, setRegistration] = useState(null);
    const [loading, setLoading] = useState(true);
    const [checks, setChecks] = useState({});
    const [startedChecks, setStartedChecks] = useState(false);

    useEffect(() => {
        const fetchRegDetails = async () => {
            try {
                const res = await api.get('/api/candidate/active-exam');
                const reg = res.data.registration;
                setRegistration(reg);

                // Build checks based on exam settings
                const newChecks = {
                    browser: { status: 'pending', label: 'Secure Window Protocol' }
                };
                if (reg.exam.requireWebcam) newChecks.camera = { status: 'pending', label: 'Webcam Authorization' };
                if (reg.exam.requireScreenShare) newChecks.screen = { status: 'pending', label: 'Screen Share Authorization' };
                if (reg.exam.requireMic) newChecks.mic = { status: 'pending', label: 'Microphone Verification' };
                
                setChecks(newChecks);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchRegDetails();
    }, [registrationId]);

    const runChecks = async () => {
        setStartedChecks(true);

        // 1. Browser Check
        setChecks(prev => ({ ...prev, browser: { ...prev.browser, status: 'loading' } }));
        await new Promise(r => setTimeout(r, 800));
        setChecks(prev => ({ ...prev, browser: { ...prev.browser, status: 'success' } }));

        // 2. Camera Check
        if (registration.exam.requireWebcam) {
            setChecks(prev => ({ ...prev, camera: { ...prev.camera, status: 'loading' } }));
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                stream.getTracks().forEach(track => track.stop());
                setChecks(prev => ({ ...prev, camera: { ...prev.camera, status: 'success' } }));
            } catch (err) {
                setChecks(prev => ({ ...prev, camera: { ...prev.camera, status: 'error' } }));
            }
        }

        // 3. Screen Share Check
        if (registration.exam.requireScreenShare) {
            setChecks(prev => ({ ...prev, screen: { ...prev.screen, status: 'loading' } }));
            try {
                const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                stream.getTracks().forEach(track => track.stop());
                setChecks(prev => ({ ...prev, screen: { ...prev.screen, status: 'success' } }));
            } catch (err) {
                setChecks(prev => ({ ...prev, screen: { ...prev.screen, status: 'error' } }));
            }
        }

        // 4. Microphone Check
        if (registration.exam.requireMic) {
            setChecks(prev => ({ ...prev, mic: { ...prev.mic, status: 'loading' } }));
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                stream.getTracks().forEach(track => track.stop());
                setChecks(prev => ({ ...prev, mic: { ...prev.mic, status: 'success' } }));
            } catch (err) {
                setChecks(prev => ({ ...prev, mic: { ...prev.mic, status: 'error' } }));
            }
        }
    };

    const allPassed = Object.values(checks).every(c => c.status === 'success');

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <Loader2 className="animate-spin" style={{ color: 'var(--primary-color)' }} size={40} />
        </div>
    );

    return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8">
            <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

                {/* Visual Status Section */}
                <div className="space-y-8">
                    <div className="relative">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="aspect-square bg-slate-900 rounded-[3rem] overflow-hidden flex items-center justify-center relative shadow-2xl"
                            style={{ boxShadow: `0 25px 50px -12px var(--primary-light)` }}
                        >
                            <div 
                                className="absolute inset-0 pointer-events-none" 
                                style={{ background: `linear-gradient(to top right, var(--primary-light), transparent)` }}
                            />
                            {allPassed ? (
                                <div className="text-center text-white">
                                    <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                                        <CheckCircle2 size={32} />
                                    </div>
                                    <p className="font-bold text-sm uppercase tracking-widest">Link Established</p>
                                </div>
                            ) : (
                                <Shield size={64} className="text-white/10" />
                            )}

                            {/* Scanning Animation */}
                            <div 
                                className="absolute left-0 right-0 h-1 blur-sm animate-[scan_3s_linear_infinite]" 
                                style={{ backgroundColor: brandColor, top: '50%' }} 
                            />
                        </motion.div>

                        <div className="absolute -bottom-4 -right-4 bg-white p-4 rounded-2xl shadow-lg border border-slate-50">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-800">Secure Protocol Active</span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {Object.entries(checks).map(([key, check]) => (
                            <div key={key} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <div className="flex items-center gap-3">
                                    <div 
                                        className={`p-2 rounded-xl transition-colors`}
                                        style={{ 
                                            backgroundColor: check.status === 'success' ? '#ecfdf5' : 
                                                            check.status === 'error' ? '#fff1f2' : '#f1f5f9',
                                            color: check.status === 'success' ? '#10b981' : 
                                                   check.status === 'error' ? '#e11d48' : '#94a3b8'
                                        }}
                                    >
                                        {key === 'camera' ? <Camera size={16} /> : key === 'screen' ? <Monitor size={16} /> : key === 'mic' ? <Mic size={16} /> : <Shield size={16} />}
                                    </div>
                                    <span className="text-xs font-bold text-slate-700">{check.label}</span>
                                </div>
                                <div>
                                    {check.status === 'loading' ? <Loader2 size={16} className="animate-spin" style={{ color: brandColor }} /> :
                                        check.status === 'success' ? <CheckCircle2 size={16} className="text-emerald-500" /> :
                                        check.status === 'error' ? <AlertTriangle size={16} className="text-rose-500" /> : null}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Instructions Section */}
                <div className="space-y-8">
                    <div>
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-4">Security Briefing</h1>
                        <p className="text-slate-500 leading-relaxed font-medium">
                            Welcome, <span style={{ color: brandColor }} className="font-bold">Candidate</span>. Before entering the exam, we must verify your hardware integrity.
                        </p>
                    </div>

                    <div 
                        className="p-6 rounded-3xl border space-y-4"
                        style={{ backgroundColor: 'var(--primary-light)', borderColor: 'var(--primary-light)' }}
                    >
                        <div className="flex gap-3">
                            <Info style={{ color: brandColor }} className="shrink-0" size={20} />
                            <div>
                                <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: brandColor }}>Testing Protocol</p>
                                <p className="text-xs leading-relaxed font-medium" style={{ color: brandColor, opacity: 0.8 }}>
                                    Window switching or unauthorized movement will be logged and flagged to your proctor in real-time.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 space-y-4">
                        {!startedChecks ? (
                            <button
                                onClick={runChecks}
                                className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase tracking-widest text-sm hover:bg-slate-800 transition-all shadow-xl"
                            >
                                Start Hardware Verification
                            </button>
                        ) : (
                            <button
                                onClick={() => navigate(`/candidate/environment/${registrationId}`)}
                                disabled={!allPassed}
                                className={`w-full py-5 rounded-[1.5rem] font-black uppercase tracking-widest text-sm flex items-center justify-center gap-3 transition-all ${allPassed
                                    ? 'text-white shadow-lg hover:brightness-110 transform hover:scale-[1.02]'
                                    : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-50'
                                    }`}
                                style={allPassed ? { backgroundColor: brandColor, boxShadow: `0 10px 15px -3px var(--primary-light)` } : {}}
                            >
                                {allPassed ? (
                                    <>Begin Authorized Session <Play size={18} /></>
                                ) : (
                                    <>Resolving Interruption... <Loader2 size={18} className="animate-spin" /></>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes scan {
                    0% { top: 0% }
                    50% { top: 100% }
                    100% { top: 0% }
                }
            `}</style>
        </div>
    );
};

export default PreExamProcedure;