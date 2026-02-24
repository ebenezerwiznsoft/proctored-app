import React, { useState, useEffect } from 'react';
import { useBranding } from '../../../context/BrandingContext';
import api from '../../../services/api';
import { Save, Layout, Type, Image as ImageIcon, Loader2, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

const AdminCustomizePage = () => {
    const { brandName, logoUrl, brandColor, theme, refreshBranding } = useBranding();
    const [formData, setFormData] = useState({
        brandName,
        logoUrl,
        brandColor,
        theme
    });
    const [logoFile, setLogoFile] = useState(null);
    const [uploadMode, setUploadMode] = useState('url'); // 'url' or 'file'
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        setFormData({ brandName, logoUrl, brandColor, theme });
    }, [brandName, logoUrl, brandColor, theme]);

    // Live Preview for Theme Mode
    useEffect(() => {
        if (formData.theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }

        // Clean up on unmount to revert to saved theme if not saved
        return () => {
            if (theme === 'dark') {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        };
    }, [formData.theme, theme]);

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
            const data = new FormData();
            data.append('brandName', formData.brandName);
            data.append('brandColor', formData.brandColor);
            data.append('theme', formData.theme);

            if (uploadMode === 'file' && logoFile) {
                data.append('logoFile', logoFile);
            } else {
                data.append('logoUrl', formData.logoUrl);
            }

            const res = await api.patch('/api/settings', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.success) {
                setMessage({ type: 'success', text: 'Branding settings updated successfully!' });
                setLogoFile(null); // Clear file after successful upload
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
                <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">System Customization</h1>
                <p className="text-slate-500 dark:text-slate-400">Manage your platform's brand identity and visual appearance.</p>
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
                                    style={{ backgroundColor: formData.brandColor }}
                                >
                                    <Layout size={20} />
                                </div>
                                <h2 className="font-semibold text-slate-800 dark:text-slate-200">White Labeling Settings</h2>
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

                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                            <Type size={16} className="text-slate-400" />
                                            Brand Name
                                        </label>
                                        <input
                                            type="text"
                                            name="brandName"
                                            value={formData.brandName}
                                            onChange={handleChange}
                                            placeholder="Enter organization name"
                                            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 outline-none transition-all bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                            style={{ borderColor: formData.brandName ? formData.brandColor : undefined, boxShadow: formData.brandName ? `0 0 0 4px ${formData.brandColor}10` : undefined }}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                            <div className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: formData.brandColor }} />
                                            Primary Theme Color
                                        </label>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="color"
                                                name="brandColor"
                                                value={formData.brandColor}
                                                onChange={handleChange}
                                                className="w-12 h-12 rounded-lg border-0 p-0 cursor-pointer overflow-hidden bg-transparent"
                                            />
                                            <input
                                                type="text"
                                                name="brandColor"
                                                value={formData.brandColor}
                                                onChange={handleChange}
                                                className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 outline-none font-mono text-sm transition-all bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100"
                                                style={{ borderColor: formData.brandColor ? formData.brandColor : undefined, boxShadow: formData.brandColor ? `0 0 0 4px ${formData.brandColor}10` : undefined }}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">This name appears in the title bar, login page, and navigation.</p>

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
                                                style={{ color: formData.theme === 'light' ? formData.brandColor : undefined }}
                                            >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="4.22" x2="19.78" y2="5.64" /></svg>
                                                Light
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, theme: 'dark' })}
                                                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-2 ${formData.theme === 'dark' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                                                style={{ color: formData.theme === 'dark' ? formData.brandColor : undefined }}
                                            >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
                                                Dark
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            <ImageIcon size={16} className="text-slate-400" />
                                            Brand Logo
                                        </label>
                                        <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
                                            <button
                                                type="button"
                                                onClick={() => setUploadMode('url')}
                                                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${uploadMode === 'url' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                                                style={{ color: uploadMode === 'url' ? formData.brandColor : undefined }}
                                            >
                                                External URL
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setUploadMode('file')}
                                                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${uploadMode === 'file' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                                                style={{ color: uploadMode === 'file' ? formData.brandColor : undefined }}
                                            >
                                                Local File
                                            </button>
                                        </div>
                                    </div>

                                    {uploadMode === 'url' ? (
                                        <div>
                                            <input
                                                type="url"
                                                name="logoUrl"
                                                value={formData.logoUrl}
                                                onChange={handleChange}
                                                placeholder="https://example.com/logo.png"
                                                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 outline-none font-mono text-sm transition-all bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                                style={{ borderColor: formData.logoUrl ? formData.brandColor : undefined, boxShadow: formData.logoUrl ? `0 0 0 4px ${formData.brandColor}10` : undefined }}
                                            />
                                            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">Provide a direct URL to your logo image.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <div className="relative group">
                                                <input
                                                    type="file"
                                                    onChange={handleFileChange}
                                                    accept="image/*"
                                                    className="hidden"
                                                    id="logo-upload"
                                                />
                                                <label
                                                    htmlFor="logo-upload"
                                                    className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-2xl p-6 transition-all cursor-pointer group"
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.borderColor = formData.brandColor;
                                                        e.currentTarget.style.backgroundColor = `${formData.brandColor}08`;
                                                        const icon = e.currentTarget.querySelector('.upload-icon');
                                                        const span = e.currentTarget.querySelector('.upload-text');
                                                        if (icon) {
                                                            icon.style.backgroundColor = formData.brandColor;
                                                            icon.style.color = 'white';
                                                        }
                                                        if (span) span.style.color = formData.brandColor;
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.borderColor = '#e2e8f0';
                                                        e.currentTarget.style.backgroundColor = 'transparent';
                                                        const icon = e.currentTarget.querySelector('.upload-icon');
                                                        const span = e.currentTarget.querySelector('.upload-text');
                                                        if (icon) {
                                                            icon.style.backgroundColor = '#f1f5f9';
                                                            icon.style.color = '#94a3b8';
                                                        }
                                                        if (span) span.style.color = '#475569';
                                                    }}
                                                >
                                                    <div className="upload-icon p-3 bg-slate-100 dark:bg-slate-700 rounded-xl mb-3 text-slate-400 transition-all duration-300">
                                                        <ImageIcon size={24} />
                                                    </div>
                                                    <span className="upload-text text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors duration-300">
                                                        {logoFile ? logoFile.name : 'Click to select or drag logo image'}
                                                    </span>
                                                    <span className="text-xs text-slate-400 dark:text-slate-500 mt-1">PNG, JPG, SVG up to 2MB</span>
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    style={{
                                        backgroundColor: loading ? undefined : formData.brandColor,
                                        boxShadow: loading ? undefined : `0 10px 15px -3px ${formData.brandColor}33`
                                    }}
                                    className="w-full text-white font-semibold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:bg-slate-400 hover:translate-y-[-1px] hover:shadow-xl"
                                >
                                    {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                                    {loading ? 'Saving Changes...' : 'Save Branding Settings'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>

                {/* Preview Section */}
                <div className="lg:col-span-1 text-white">
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-slate-900 rounded-2xl p-6 shadow-xl space-y-6 sticky top-8"
                    >
                        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Live Preview</h3>

                        <div className="space-y-8">
                            {/* Navigation Preview */}
                            <div className="space-y-3">
                                <p className="text-[10px] text-slate-500 font-medium uppercase">Navigation Header Preview</p>
                                <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
                                    {((uploadMode === 'file' && logoFile) || formData.logoUrl) ? (
                                        <img
                                            src={uploadMode === 'file' && logoFile ? URL.createObjectURL(logoFile) : formData.logoUrl}
                                            alt="Logo"
                                            className="w-8 h-8 rounded-lg object-contain"
                                        />
                                    ) : (
                                        <div
                                            className="w-8 h-8 rounded-lg flex items-center justify-center"
                                            style={{ backgroundColor: formData.brandColor }}
                                        >
                                            <Layout className="text-white w-4 h-4" />
                                        </div>
                                    )}
                                    <span className="font-bold text-sm tracking-tight truncate max-w-[120px]">
                                        {formData.brandName || 'ProctoredExam'}
                                    </span>
                                </div>
                            </div>

                            {/* App Icon Preview */}
                            <div className="space-y-3">
                                <p className="text-[10px] text-slate-500 font-medium uppercase">App Icon Preview</p>
                                <div className="flex justify-center">
                                    <div
                                        className="w-24 h-24 rounded-[2rem] flex items-center justify-center shadow-2xl transition-all duration-300"
                                        style={{
                                            backgroundColor: formData.brandColor,
                                            boxShadow: `0 20px 25px -5px ${formData.brandColor}44`
                                        }}
                                    >
                                        {((uploadMode === 'file' && logoFile) || formData.logoUrl) ? (
                                            <img
                                                src={uploadMode === 'file' && logoFile ? URL.createObjectURL(logoFile) : formData.logoUrl}
                                                alt="Logo"
                                                className="w-14 h-14 object-contain"
                                            />
                                        ) : (
                                            <Layout className="text-white w-12 h-12" />
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                                <p className="text-[11px] text-slate-400 italic">"The changes will be reflected globally across all user dashboards and the login interface."</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default AdminCustomizePage;
