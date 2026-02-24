import React from 'react';
import { Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBranding } from '../../context/BrandingContext';

const TopBar = ({ onToggleSidebar }) => {
  const { email, role } = useAuth();
  const { brandName, logoUrl, brandColor } = useBranding();

  return (
    <div className="h-full px-6 flex items-center justify-between bg-white dark:bg-slate-900">
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-400 focus:outline-none"
        >
          <Menu size={22} />
        </button>
        <div className="flex items-center gap-3 select-none">
          {logoUrl && (
            <img src={logoUrl} alt="Logo" className="w-9 h-9 rounded-xl object-contain" />
          )}
          <span className="text-lg font-semibold text-slate-800 tracking-tight hidden sm:block">
            {brandName.includes(' ') ? (
              <>
                {brandName.split(' ')[0]}<span style={{ color: brandColor }}> {brandName.split(' ').slice(1).join(' ')}</span>
              </>
            ) : (
              <span style={{ color: brandColor }}>{brandName}</span>
            )}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden md:flex flex-col items-end leading-tight">
          <span className="text-sm font-semibold text-slate-700">{email}</span>
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border mt-1"
            style={{
              color: brandColor,
              backgroundColor: `${brandColor}15`,
              borderColor: `${brandColor}33`
            }}
          >
            {role}
          </span>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-lg border-2 border-white select-none transition-all duration-300"
          style={{
            backgroundColor: brandColor,
            boxShadow: `0 8px 15px -3px ${brandColor}44`
          }}
        >
          {email ? email[0].toUpperCase() : 'U'}
        </div>
      </div>
    </div>
  );
};

export default TopBar;