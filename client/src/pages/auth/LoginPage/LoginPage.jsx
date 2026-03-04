import React, { useState, useEffect } from 'react';
import { Mail, Lock, ArrowRight, Loader2, AlertCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../../context/AuthContext';
import { useBranding } from '../../../context/BrandingContext';
import api from '../../../services/api';

const ProctorLightLogin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { brandName, logoUrl, updatePersonalTheme } = useBranding();
  const brandColor = '#2563eb';

  // Force login page to always render in light mode, even if app theme is dark
  useEffect(() => {
    const wasDark = document.documentElement.classList.contains('dark');
    if (wasDark) {
      document.documentElement.classList.remove('dark');
    }

    return () => {
      if (wasDark) {
        document.documentElement.classList.add('dark');
      }
    };
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/api/auth/login', { email, password });
      const { accessToken, refreshToken, userId, role, theme: userTheme } = res.data;

      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);

      // Sync theme returned from server to local state
      if (userTheme) {
        updatePersonalTheme(userTheme);
      }

      login(userId, role, email, userTheme);

      if (role === 'ADMIN') {
        navigate('/admin');
      } else if (role === 'SUPERUSER') {
        navigate('/superuser');
      } else if (role === 'PROCTOR') {
        navigate('/proctor');
      } else if (role === 'CANDIDATE') {
        navigate('/candidate');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (setter) => (e) => {
    setter(e.target.value);
    if (error) setError('');
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-slate-100 flex flex-col items-center justify-center p-6 text-slate-900 font-sans relative overflow-hidden">

      {/* Soft Background Glow using Brand Color */}
      <div
        className="absolute w-[600px] h-[600px] blur-[120px] rounded-full -z-10 opacity-10"
        style={{ backgroundColor: brandColor }}
      ></div>

      {/* Brand Header */}
      <div className="flex flex-col items-center mb-10 text-center">
        {logoUrl ? (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="w-16 h-16 flex items-center justify-center mb-5 overflow-hidden"
          >
            <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
          </motion.div>
        ) : (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6 }}
            style={{ backgroundColor: brandColor }}
            className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-xl mb-5 text-white"
          >
            <Lock size={32} />
          </motion.div>
        )}

        <h1 className="text-3xl font-semibold tracking-tight">
          {brandName.includes(' ') ? (
            <>
              {brandName.split(' ')[0]}<span style={{ color: brandColor }}> {brandName.split(' ').slice(1).join(' ')}</span>
            </>
          ) : (
            <span style={{ color: brandColor }}>{brandName}</span>
          )}
        </h1>

        <p className="text-slate-500 text-sm mt-2">
          Secure Candidate Authentication
        </p>
      </div>

      {/* Premium Glass Card */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-[420px] bg-white/80 backdrop-blur-xl border border-white/40 rounded-2xl p-10 shadow-[0_20px_60px_rgba(0,0,0,0.08)]"
      >
        <form className="space-y-6" onSubmit={handleSubmit}>

          {/* Error Message */}
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-start gap-3 mb-2">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                  <p className="text-sm font-medium text-red-800 flex-1">{error}</p>
                  <button onClick={() => setError('')} className="text-red-400 hover:text-red-600">
                    <X size={16} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Email Input */}
          <input
            type="email"
            placeholder="name@university.edu"
            value={email}
            onChange={handleInputChange(setEmail)}
            required
            disabled={loading}
            className="w-full bg-slate-50 border border-slate-100 rounded-xl py-3.5 pl-11 pr-4 text-slate-900 placeholder:text-slate-300 focus:outline-none transition-all"
            style={{ borderColor: email ? brandColor : undefined }}
          />

          {/* Password Input */}
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={handleInputChange(setPassword)}
            required
            disabled={loading}
            className="w-full bg-slate-50 border border-slate-100 rounded-xl py-3.5 pl-11 pr-4 text-slate-900 placeholder:text-slate-300 focus:outline-none transition-all"
            style={{ borderColor: password ? brandColor : undefined }}
          />

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: brandColor,
              boxShadow: `0 10px 20px -5px ${brandColor}44`
            }}
            className="w-full text-white font-semibold py-4 rounded-xl shadow-xl transition-all flex items-center justify-center gap-3 mt-4 transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in securely
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default ProctorLightLogin;