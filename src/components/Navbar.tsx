import React from 'react';
import { Bell, Globe, MapPin, Bot, Settings } from 'lucide-react';
import { Language } from '../types';
import { getDistrictNameBn } from '../data/bangladeshAgriData';

interface NavbarProps {
  language: Language;
  onToggleLanguage?: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenSettings?: () => void;
  onOpenChat: () => void;
  activeDistrict?: string;
  onClickDistrict?: () => void;
  isFirebaseConnected?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  onToggleLanguage,
  unreadNotifications,
  onOpenNotifications,
  onOpenSettings,
  onOpenChat,
  activeDistrict,
  onClickDistrict,
}) => {
  const isBn = language === 'bn';

  return (
    <header className="sticky top-0 z-40 bg-white/62 dark:bg-[#071D13]/56 backdrop-blur-2xl saturate-150 text-slate-900 dark:text-white border-b border-white/55 dark:border-white/14 shadow-[0_8px_32px_-12px_rgba(6,35,21,0.28)] pt-safe">
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Mark */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 shadow-md overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-[#0B5334]/25 dark:ring-[#BFE84C]/50">
            <img
              src="/logo.png"
              alt="Krishi Guide Logo"
              className="w-full h-full object-cover rounded-full scale-[1.24]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white leading-tight whitespace-nowrap block">
              Krishi <span className="text-[#0B5334] dark:text-[#BFE84C]">Guide.</span>
            </span>
            {activeDistrict && (
              <button
                type="button"
                onClick={onClickDistrict}
                className="sm:hidden flex items-center gap-1 text-[11px] font-medium text-slate-700 dark:text-emerald-100/80 truncate cursor-pointer"
              >
                <MapPin className="w-3 h-3 text-[#0B5334] dark:text-[#BFE84C] shrink-0" />
                <span className="truncate">
                  {isBn ? `${getDistrictNameBn(activeDistrict)}, বাংলাদেশ` : `${activeDistrict}, BD`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Zone 2 & 3: District + Circular Frosted Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeDistrict && (
            <button
              type="button"
              onClick={onClickDistrict}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/8 dark:bg-white/10 hover:bg-emerald-950/14 dark:hover:bg-white/18 backdrop-blur-md border border-slate-900/10 dark:border-white/18 text-xs font-semibold text-slate-800 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isBn ? 'মানচিত্রে জেলা পরিবর্তন করুন' : 'Change district on map'}
            >
              <MapPin className="w-3.5 h-3.5 text-[#0B5334] dark:text-[#BFE84C] shrink-0" />
              <span>{isBn ? getDistrictNameBn(activeDistrict) : activeDistrict}</span>
            </button>
          )}

          {onToggleLanguage && (
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-950/8 dark:bg-white/10 hover:bg-emerald-950/14 dark:hover:bg-white/18 backdrop-blur-md border border-slate-900/10 dark:border-white/18 text-xs font-bold text-slate-800 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isBn ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
            >
              <Globe className="w-3.5 h-3.5 text-[#0B5334] dark:text-[#BFE84C]" />
              <span>{isBn ? 'EN' : 'বাংলা'}</span>
            </button>
          )}

          <button
            id="navbar-ai-assistant-btn"
            type="button"
            onClick={onOpenChat}
            className="hidden md:inline-flex items-center gap-1.5 glass-hero-emerald hover:brightness-110 text-white text-xs px-3.5 py-1.5 rounded-full shadow-sm transition-all font-bold active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            title={isBn ? 'এআই কৃষিবিদকে জিজ্ঞাসা করুন' : 'Ask AI Agronomist'}
          >
            <Bot className="w-3.5 h-3.5 text-[#D8E9A8]" />
            <span>{isBn ? 'এআই কৃষিবিদ' : 'AI Agronomist'}</span>
          </button>

          {onOpenSettings && (
            <button
              id="navbar-settings-btn"
              type="button"
              onClick={onOpenSettings}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-950/8 dark:bg-white/10 hover:bg-emerald-950/16 dark:hover:bg-white/20 border border-slate-900/10 dark:border-white/18 transition-colors flex items-center justify-center cursor-pointer shrink-0"
              aria-label={isBn ? 'সেটিংস ও থিম' : 'Settings & Theme'}
              title={isBn ? 'সেটিংস ও থিম' : 'Settings & Theme'}
            >
              <Settings className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-slate-800 dark:text-white" />
            </button>
          )}

          <button
            id="navbar-notifications-btn"
            type="button"
            onClick={onOpenNotifications}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-950/8 dark:bg-white/10 hover:bg-emerald-950/16 dark:hover:bg-white/20 border border-slate-900/10 dark:border-white/18 transition-colors flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-slate-800 dark:text-white" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#BFE84C] text-[10px] font-black font-mono-tabular text-slate-950 shadow-sm ring-2 ring-white dark:ring-[#071D13]">
                {unreadNotifications}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
