import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const BrandingContext = createContext();

const CACHE_KEY = 'app_branding';

// Read from localStorage immediately to avoid flash of default color
const getCachedBranding = () => {
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) return JSON.parse(cached);
    } catch (_) { }
    return { brandName: 'ProctoredExam', logoUrl: '', brandColor: '#2563eb', theme: 'light' };
};

// Apply branding CSS + theme class synchronously so it takes effect before render
const applyBrandingToDOM = ({ brandColor, theme }) => {
    // Always apply brand color variables (used across the app)
    if (brandColor) {
        document.documentElement.style.setProperty('--primary-color', brandColor);
        document.documentElement.style.setProperty('--primary-light', `${brandColor}15`);
        document.documentElement.style.setProperty('--primary-hover', `${brandColor}dd`);
    }

    // Do NOT let theme (dark mode) affect the public login routes
    const isLoginRoute =
        typeof window !== 'undefined' &&
        (window.location.pathname === '/' || window.location.pathname === '/login');

    if (isLoginRoute) {
        document.documentElement.classList.remove('dark');
        return;
    }

    if (theme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
};

// Apply immediately on module load (before React renders)
applyBrandingToDOM(getCachedBranding());

export const BrandingProvider = ({ children }) => {
    const [branding, setBranding] = useState(getCachedBranding);
    const [loading, setLoading] = useState(true);

    const fetchBranding = async () => {
        try {
            const res = await api.get('/api/settings');
            if (res.data.success && res.data.settings) {
                const fresh = {
                    brandName: res.data.settings.brandName || 'ProctoredExam',
                    logoUrl: res.data.settings.logoUrl || '',
                    brandColor: res.data.settings.brandColor || '#2563eb',
                    theme: res.data.settings.theme || 'light'
                };
                setBranding(fresh);
                localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
                applyBrandingToDOM(fresh);
            }
        } catch (error) {
            console.error('Error fetching branding settings:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBranding();
    }, []);

    const updateBranding = (newBranding) => {
        setBranding((prev) => {
            const updated = { ...prev, ...newBranding };
            localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
            applyBrandingToDOM(updated);
            return updated;
        });
    };

    return (
        <BrandingContext.Provider value={{ ...branding, loading, refreshBranding: fetchBranding, updateBranding }}>
            {children}
        </BrandingContext.Provider>
    );
};

export const useBranding = () => {
    const context = useContext(BrandingContext);
    if (!context) {
        throw new Error('useBranding must be used within a BrandingProvider');
    }
    return context;
};
