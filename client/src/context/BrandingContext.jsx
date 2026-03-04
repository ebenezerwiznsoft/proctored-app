import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const BrandingContext = createContext();

const CACHE_KEY = 'app_branding';
const THEME_KEY = 'user_personal_theme';

// Read from localStorage immediately to avoid flash of default color
const getCachedBranding = () => {
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) return JSON.parse(cached);
    } catch (_) { }
    return { brandName: 'ProctoredExam', logoUrl: '', brandColor: '#2563eb' };
};

const getCachedTheme = () => {
    return localStorage.getItem(THEME_KEY) || 'light';
};

// Apply branding CSS + theme class synchronously so it takes effect before render
const applyBrandingToDOM = ({ brandColor }) => {
    // Always apply brand color variables (used across the app)
    if (brandColor) {
        document.documentElement.style.setProperty('--primary-color', brandColor);
        document.documentElement.style.setProperty('--primary-light', `${brandColor}15`);
        document.documentElement.style.setProperty('--primary-hover', `${brandColor}dd`);
    }

    // Determine current section
    const path = typeof window !== 'undefined' ? window.location.pathname : '';
    const isLoginRoute = path === '/' || path === '/login';

    // 1. Force light mode for login (branding/accessibility requirement usually)
    if (isLoginRoute) {
        document.documentElement.classList.remove('dark');
        return;
    }

    // 2. Apply theme from localStorage (Personal preference)
    const activeTheme = getCachedTheme();
    if (activeTheme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
};

// Apply immediately on module load (before React renders)
applyBrandingToDOM(getCachedBranding());

export const BrandingProvider = ({ children }) => {
    const [branding, setBranding] = useState(getCachedBranding);
    const [theme, setTheme] = useState(getCachedTheme);
    const [loading, setLoading] = useState(true);

    const fetchBranding = async () => {
        try {
            const res = await api.get('/api/settings');
            if (res.data.success && res.data.settings) {
                const freshBranding = {
                    brandName: res.data.settings.brandName || 'ProctoredExam',
                    logoUrl: res.data.settings.logoUrl || '',
                    brandColor: res.data.settings.brandColor || '#2563eb'
                };
                setBranding(freshBranding);
                localStorage.setItem(CACHE_KEY, JSON.stringify(freshBranding));
                applyBrandingToDOM(freshBranding);
            }
        } catch (error) {
            console.error('Error fetching branding settings:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBranding();
        // Also apply theme on mount/route change if needed
        applyBrandingToDOM(branding);
    }, []);

    const updateBranding = (newBranding) => {
        setBranding((prev) => {
            const updated = { ...prev, ...newBranding };
            localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
            applyBrandingToDOM(updated);
            return updated;
        });
    };

    const updatePersonalTheme = (newTheme) => {
        setTheme(newTheme);
        localStorage.setItem(THEME_KEY, newTheme);
        applyBrandingToDOM(branding);
    };

    return (
        <BrandingContext.Provider value={{
            ...branding,
            theme,
            loading,
            refreshBranding: fetchBranding,
            updateBranding,
            updatePersonalTheme
        }}>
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
