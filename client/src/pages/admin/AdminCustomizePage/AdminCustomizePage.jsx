import React, { useState, useEffect } from 'react';
import { useBranding } from '../../../context/BrandingContext';
import api from '../../../services/api';
import { Save, Layout, Type, Image as ImageIcon, Loader2, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

const AdminCustomizePage = () => {
    const { brandName, logoUrl, brandColor, theme, refreshBranding, updatePersonalTheme } = useBranding();

    const [formData, setFormData] = useState({
        theme: theme || 'light'
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        setFormData({ theme: theme || 'light' });
    }, [theme]);

    // Live Preview for Theme Mode
    useEffect(() => {
        if (formData.theme !== theme) {
            updatePersonalTheme(formData.theme);
        }
    }, [formData.theme]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            // Update personal theme in DB
            const res = await api.patch('/api/auth/theme', {
                theme: formData.theme
            });

            if (res.data.success) {
                setMessage({ type: 'success', text: 'Personal appearance pattern updated successfully!' });
                refreshBranding();
            }
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update settings' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Personal Appearance</h1>
                <p className="text-slate-500 dark:text-slate-400">Manage your individual interface theme and visual preferences.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Form Section */}
                <div className="lg:col-span-2">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
                    >
                        <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/80">
                            <div className="flex items-center gap-3">
                                <div
                                    className="p-2 rounded-lg text-white"
                                    style={{ backgroundColor: brandColor }}
                                >
                                    <Layout size={20} />
                                </div>
                                <h2 className="font-semibold text-slate-800 dark:text-slate-200">Appearance Settings</h2>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            {message.text && (
                                <div className={`p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'
                                    }`}>
                                    {message.type === 'success' ? <CheckCircle2 size={18} /> : null}
                                    <span className="text-sm font-medium">{message.text}</span>
                                </div>
                            )}


                            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            <Layout size={16} className="text-slate-400" />
                                            Theme Appearance
                                        </label>
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Select your preferred system-wide appearance.</p>
                                    </div>
                                    <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, theme: 'light' })}
                                            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-2 ${formData.theme === 'light' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                                            style={{ color: formData.theme === 'light' ? brandColor : undefined }}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="4.22" x2="19.78" y2="5.64" /></svg>
                                            Light
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, theme: 'dark' })}
                                            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-2 ${formData.theme === 'dark' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                                            style={{ color: formData.theme === 'dark' ? brandColor : undefined }}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
                                            Dark
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    style={{
                                        backgroundColor: loading ? undefined : brandColor,
                                        boxShadow: loading ? undefined : `0 10px 15px -3px ${brandColor}33`
                                    }}
                                    className="w-full text-white font-semibold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:bg-slate-400 hover:translate-y-[-1px] hover:shadow-xl"
                                >
                                    {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                                    {loading ? 'Saving Preference...' : 'Save Appearance Pattern'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>

                {/* Preview Section */}
                <div className={`lg:col-span-1 ${formData.theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`${formData.theme === 'dark' ? 'bg-slate-900 border-white/5' : 'bg-white border-slate-200'} rounded-[2rem] p-8 shadow-2xl space-y-8 sticky top-8 border transition-colors duration-500`}
                    >
                        <h3 className={`text-[10px] font-black uppercase tracking-[0.3em] mb-6 ${formData.theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Live Preview</h3>

                        <div className="space-y-10">
                            {/* Navigation Preview */}
                            <div className="space-y-4">
                                <p className={`text-[10px] font-black uppercase tracking-widest ${formData.theme === 'dark' ? 'text-slate-600' : 'text-slate-400'}`}>Navigation Header</p>
                                <div className={`flex items-center gap-4 p-4 rounded-2xl border transition-colors ${formData.theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-100'}`}>
                                    {logoUrl ? (
                                        <img
                                            src={logoUrl}
                                            alt="Logo"
                                            className="w-9 h-9 rounded-xl object-contain"
                                        />
                                    ) : (
                                        <div
                                            className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                                            style={{ backgroundColor: brandColor }}
                                        >
                                            <Layout className="w-5 h-5" />
                                        </div>
                                    )}
                                    <span className="font-bold text-sm tracking-tight truncate max-w-[140px]">
                                        {brandName || 'ProctoredExam'}
                                    </span>
                                </div>
                            </div>

                            {/* App Icon Preview */}
                            <div className="space-y-4">
                                <p className={`text-[10px] font-black uppercase tracking-widest ${formData.theme === 'dark' ? 'text-slate-600' : 'text-slate-400'}`}>App Icon Preview</p>
                                <div className="flex justify-center">
                                    <div
                                        className="w-28 h-28 rounded-[2.5rem] flex items-center justify-center shadow-2xl transition-all duration-300"
                                        style={{
                                            backgroundColor: brandColor,
                                            boxShadow: `0 20px 40px -8px ${brandColor}66`
                                        }}
                                    >
                                        {logoUrl ? (
                                            <img
                                                src={logoUrl}
                                                alt="Logo"
                                                className="w-16 h-16 object-contain drop-shadow-lg"
                                            />
                                        ) : (
                                            <Layout className="text-white w-14 h-14" />
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className={`p-6 rounded-3xl border text-center transition-colors ${formData.theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-100'}`}>
                                <p className={`text-[11px] font-medium leading-relaxed italic opacity-80 ${formData.theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>"Global branding settings are managed by the Superuser. Your local theme preference applies to your dashboard experience."</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default AdminCustomizePage;
