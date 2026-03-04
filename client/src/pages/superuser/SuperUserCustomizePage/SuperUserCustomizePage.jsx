import React, { useState, useEffect } from 'react';
import { useBranding } from '../../../context/BrandingContext';
import api from '../../../services/api';
import { Save, Layout, Type, Image as ImageIcon, Loader2, CheckCircle2, Shield } from 'lucide-react';
import { motion } from 'framer-motion';

const SuperUserCustomizePage = () => {
    const { brandName, logoUrl, brandColor, theme, refreshBranding, updatePersonalTheme } = useBranding();

    const [formData, setFormData] = useState({
        brandName: brandName || '',
        logoUrl: logoUrl || '',
        brandColor: brandColor || '#1e293b',
        theme: theme || 'light'
    });
    const [logoFile, setLogoFile] = useState(null);
    const [uploadMode, setUploadMode] = useState('url'); // 'url' or 'file'
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        setFormData(prev => ({
            ...prev,
            brandName,
            logoUrl,
            brandColor,
            theme
        }));
    }, [brandName, logoUrl, brandColor, theme]);

    // Update local preview immediately when theme changes in form
    useEffect(() => {
        if (formData.theme !== theme) {
            updatePersonalTheme(formData.theme);
        }
    }, [formData.theme]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setLogoFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            // 1. Sync theme to personal DB profile
            await api.patch('/api/auth/theme', { theme: formData.theme });

            // 2. Update Brand Identity globally
            const data = new FormData();
            data.append('brandName', formData.brandName);
            data.append('brandColor', formData.brandColor);
            // Theme is intentionally excluded from global settings

            if (uploadMode === 'file' && logoFile) {
                data.append('logoFile', logoFile);
            } else {
                data.append('logoUrl', formData.logoUrl);
            }

            const res = await api.patch('/api/settings', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.success) {
                setMessage({ type: 'success', text: 'Branding updated globally. Theme applied to your session!' });
                setLogoFile(null);
                refreshBranding();
            }
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update settings' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-transparent p-4 lg:p-8 font-sans">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex flex-col gap-2">
                    <h1 className="text-4xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Workspace Customization</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium">Control the global branding, theme, and identity of the entire platform.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Form Section */}
                    <div className="lg:col-span-2">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-slate-200/60 dark:border-slate-700 shadow-sm overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-50 dark:border-slate-700 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div
                                        className="p-3 rounded-2xl text-white shadow-lg"
                                        style={{ backgroundColor: formData.brandColor, boxShadow: `0 8px 20px -4px ${formData.brandColor}66` }}
                                    >
                                        <Layout size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">Branding & Identity</h2>
                                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Global Configuration</p>
                                    </div>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="p-10 space-y-8">
                                {message.text && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className={`p-5 rounded-2xl flex items-center gap-4 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
                                            }`}
                                    >
                                        <div className={`p-2 rounded-xl ${message.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'} text-white`}>
                                            {message.type === 'success' ? <CheckCircle2 size={18} /> : <ImageIcon size={18} />}
                                        </div>
                                        <span className="text-sm font-black">{message.text}</span>
                                    </motion.div>
                                )}

                                {/* SECTION 1: Identity & Branding */}
                                <div className="space-y-6">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: formData.brandColor }} />
                                        <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest">Identity & Branding</h3>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                                Brand Name
                                            </label>
                                            <div className="relative group">
                                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-slate-600">
                                                    <Type size={18} />
                                                </div>
                                                <input
                                                    type="text"
                                                    name="brandName"
                                                    value={formData.brandName}
                                                    onChange={handleChange}
                                                    placeholder="e.g. Skillvyn Assessments"
                                                    className="w-full bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold text-slate-700 dark:text-slate-200 transition-all focus:ring-4 outline-none"
                                                    style={{ borderColor: formData.brandName ? formData.brandColor : undefined, '--tw-ring-color': `${formData.brandColor}15` }}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                                Primary Color
                                            </label>
                                            <div className="flex items-center gap-4">
                                                <div className="relative shrink-0">
                                                    <input
                                                        type="color"
                                                        name="brandColor"
                                                        value={formData.brandColor}
                                                        onChange={handleChange}
                                                        className="w-14 h-14 rounded-2xl border-0 p-0 cursor-pointer overflow-hidden bg-transparent shadow-sm"
                                                    />
                                                </div>
                                                <input
                                                    type="text"
                                                    name="brandColor"
                                                    value={formData.brandColor}
                                                    onChange={handleChange}
                                                    className="flex-1 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl px-5 py-3.5 outline-none font-mono text-xs font-black tracking-widest transition-all focus:ring-4"
                                                    style={{ borderColor: formData.brandColor ? formData.brandColor : undefined, '--tw-ring-color': `${formData.brandColor}15` }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-4">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                                Workspace Logo
                                            </label>
                                            <div className="flex bg-slate-100 dark:bg-slate-700/50 p-1 rounded-xl shadow-inner">
                                                <button
                                                    type="button"
                                                    onClick={() => setUploadMode('url')}
                                                    className={`px-4 py-1.5 text-[10px] font-black rounded-lg transition-all ${uploadMode === 'url' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-400'}`}
                                                    style={{ color: uploadMode === 'url' ? formData.brandColor : undefined }}
                                                >
                                                    URL
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setUploadMode('file')}
                                                    className={`px-4 py-1.5 text-[10px] font-black rounded-lg transition-all ${uploadMode === 'file' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-400'}`}
                                                    style={{ color: uploadMode === 'file' ? formData.brandColor : undefined }}
                                                >
                                                    FILE
                                                </button>
                                            </div>
                                        </div>

                                        {uploadMode === 'url' ? (
                                            <div className="relative group">
                                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                                    <ImageIcon size={18} />
                                                </div>
                                                <input
                                                    type="url"
                                                    name="logoUrl"
                                                    value={formData.logoUrl}
                                                    onChange={handleChange}
                                                    placeholder="https://your-brand.com/logo.svg"
                                                    className="w-full bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold text-slate-700 dark:text-slate-200 transition-all focus:ring-4 outline-none"
                                                    style={{ borderColor: formData.logoUrl ? formData.brandColor : undefined, '--tw-ring-color': `${formData.brandColor}15` }}
                                                />
                                            </div>
                                        ) : (
                                            <div className="relative group">
                                                <input
                                                    type="file"
                                                    onChange={handleFileChange}
                                                    accept="image/*"
                                                    className="hidden"
                                                    id="logo-upload-su"
                                                />
                                                <label
                                                    htmlFor="logo-upload-su"
                                                    className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-3xl p-10 transition-all cursor-pointer bg-slate-50 dark:bg-slate-700/30 hover:bg-white dark:hover:bg-slate-700"
                                                    style={{ borderColor: logoFile ? formData.brandColor : undefined }}
                                                >
                                                    <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm mb-4 text-slate-400 transition-all duration-300"
                                                        style={logoFile ? { backgroundColor: formData.brandColor, color: 'white' } : {}}
                                                    >
                                                        <ImageIcon size={28} />
                                                    </div>
                                                    <span className="text-sm font-black text-slate-800 dark:text-slate-200">
                                                        {logoFile ? logoFile.name : 'Drop your logo here or click to browse'}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Vector or High-Res PNG preferred</span>
                                                </label>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* SECTION 2: Appearance Settings */}
                                <div className="space-y-6 pt-10 border-t border-slate-100 dark:border-slate-700">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: formData.brandColor }} />
                                        <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest">Appearance & Theme</h3>
                                    </div>

                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-700/30 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-700">
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                                Theme Interface
                                            </label>
                                            <p className="text-xs text-slate-500 font-medium mt-1">Global dark/light mode preference.</p>
                                        </div>
                                        <div className="flex bg-white dark:bg-slate-800 p-1.5 rounded-2xl shadow-sm shrink-0 border border-slate-100 dark:border-slate-700">
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, theme: 'light' })}
                                                className={`px-8 py-2.5 text-xs font-black rounded-xl transition-all flex items-center gap-2 ${formData.theme === 'light' ? 'bg-slate-100 dark:bg-slate-700 shadow-inner' : 'text-slate-400 hover:text-slate-600'}`}
                                                style={{ color: formData.theme === 'light' ? formData.brandColor : undefined }}
                                            >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
                                                LIGHT
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, theme: 'dark' })}
                                                className={`px-8 py-2.5 text-xs font-black rounded-xl transition-all flex items-center gap-2 ${formData.theme === 'dark' ? 'bg-slate-100 dark:bg-slate-700 shadow-inner' : 'text-slate-400 hover:text-slate-600'}`}
                                                style={{ color: formData.theme === 'dark' ? formData.brandColor : undefined }}
                                            >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>
                                                DARK
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-8">
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        style={{
                                            backgroundColor: loading ? undefined : formData.brandColor,
                                            boxShadow: loading ? undefined : `0 12px 24px -6px ${formData.brandColor}66`
                                        }}
                                        className="w-full text-white text-sm font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50 hover:brightness-110 active:scale-[0.98]"
                                    >
                                        {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                                        {loading ? 'SYNCHRONIZING...' : 'UPDATE GLOBAL WORKSPACE'}
                                    </button>
                                </div>
                            </form>

                        </motion.div>
                    </div>

                    {/* Preview Section */}
                    <div className="lg:col-span-1">
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className={`rounded-[2.5rem] p-8 shadow-2xl space-y-8 sticky top-8 border transition-colors duration-500 ${formData.theme === 'dark'
                                ? 'bg-slate-900 border-white/5 text-white'
                                : 'bg-white border-slate-200 text-slate-800'
                                }`}
                        >
                            <h3 className={`text-[10px] font-black uppercase tracking-[0.3em] mb-6 ${formData.theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                                }`}>Real-time Preview</h3>

                            <div className="space-y-10">
                                {/* Navigation Preview */}
                                <div className="space-y-4">
                                    <p className={`text-[10px] font-black uppercase tracking-widest ${formData.theme === 'dark' ? 'text-slate-600' : 'text-slate-400'
                                        }`}>Interface Header</p>
                                    <div className={`flex items-center gap-4 p-4 rounded-3xl border shadow-inner transition-colors ${formData.theme === 'dark'
                                        ? 'bg-white/5 border-white/10'
                                        : 'bg-slate-50 border-slate-100'
                                        }`}>
                                        {((uploadMode === 'file' && logoFile) || formData.logoUrl) ? (
                                            <img
                                                src={uploadMode === 'file' && logoFile ? URL.createObjectURL(logoFile) : formData.logoUrl}
                                                alt="Logo"
                                                className="w-9 h-9 rounded-xl object-contain"
                                            />
                                        ) : (
                                            <div
                                                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black"
                                                style={{ backgroundColor: formData.brandColor }}
                                            >
                                                <Layout size={18} />
                                            </div>
                                        )}
                                        <span className={`font-black text-sm tracking-tight truncate max-w-[140px] ${formData.theme === 'dark' ? 'text-white' : 'text-slate-800'
                                            }`}>
                                            {formData.brandName || 'Skillvyn'}
                                        </span>
                                    </div>
                                </div>

                                {/* App Icon Preview */}
                                <div className="space-y-4">
                                    <p className={`text-[10px] font-black uppercase tracking-widest ${formData.theme === 'dark' ? 'text-slate-600' : 'text-slate-400'
                                        }`}>Global Brand Icon</p>
                                    <div className="flex justify-center">
                                        <div
                                            className="w-28 h-28 rounded-[2.5rem] flex items-center justify-center shadow-2xl relative group"
                                            style={{
                                                backgroundColor: formData.brandColor,
                                                boxShadow: `0 20px 40px -8px ${formData.brandColor}66`
                                            }}
                                        >
                                            <div className="absolute inset-0 bg-white/10 rounded-[2.5rem] opacity-0 group-hover:opacity-100 transition-opacity" />
                                            {((uploadMode === 'file' && logoFile) || formData.logoUrl) ? (
                                                <img
                                                    src={uploadMode === 'file' && logoFile ? URL.createObjectURL(logoFile) : formData.logoUrl}
                                                    alt="Logo"
                                                    className="w-16 h-16 object-contain drop-shadow-lg"
                                                />
                                            ) : (
                                                <Layout className="text-white w-14 h-14" />
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className={`p-6 rounded-3xl border transition-colors ${formData.theme === 'dark'
                                    ? 'bg-white/5 border-white/10'
                                    : 'bg-slate-50 border-slate-100'
                                    }`}>
                                    <div className="flex gap-3 text-amber-500 mb-2">
                                        <Shield size={16} />
                                        <span className="text-[10px] font-black uppercase tracking-[0.1em]">Superuser Oversight</span>
                                    </div>
                                    <p className={`text-[11px] font-medium leading-relaxed italic opacity-80 ${formData.theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
                                        }`}>
                                        "Updating these settings will redefine the platform identity for all Admins, Proctors, and Candidates instantly."
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SuperUserCustomizePage;
