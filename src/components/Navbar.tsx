import React from 'react';
import { Bell, Globe, MapPin, Bot, Settings, Sun, Moon } from 'lucide-react';
import { Language } from '../types';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import { RonguAvatar } from './RonguAvatar';

interface NavbarProps {
  language: Language;
  onToggleLanguage?: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenSettings?: () => void;
  onOpenChat: () => void;
  onOpenGuide?: () => void;
  activeDistrict?: string;
  onClickDistrict?: () => void;
  isFirebaseConnected?: boolean;
  isNight?: boolean;
  onToggleDayNight?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  onToggleLanguage,
  unreadNotifications,
  onOpenNotifications,
  onOpenSettings,
  onOpenChat,
  onOpenGuide,
  activeDistrict,
  onClickDistrict,
  isNight = false,
  onToggleDayNight,
}) => {
  const isBn = language === 'bn';

  return (
    <header className="sticky top-0 z-40 bg-white/72 dark:bg-[#071D13]/62 backdrop-blur-xl text-slate-900 dark:text-white border-b border-white/60 dark:border-white/12 shadow-[0_8px_28px_-12px_rgba(6,35,21,0.22)] pt-safe">
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Mark */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white shadow-md overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-[#0B5334]/25 dark:ring-[#BFE84C]/50">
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

        {/* Zone 2 & 3: District + Frosted Glass Action Pills */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeDistrict && (
            <button
              type="button"
              onClick={onClickDistrict}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/16 backdrop-blur-md border border-slate-900/10 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isBn ? 'মানচিত্রে জেলা পরিবর্তন করুন' : 'Change district on map'}
            >
              <MapPin className="w-3.5 h-3.5 text-[#0B5334] dark:text-[#BFE84C] shrink-0" />
              <span>{isBn ? getDistrictNameBn(activeDistrict) : activeDistrict}</span>
            </button>
          )}

          {onToggleDayNight && (
            <button
              id="navbar-day-night-toggle-btn"
              type="button"
              onClick={onToggleDayNight}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/16 backdrop-blur-md border border-slate-900/10 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={
                isNight
                  ? isBn
                    ? 'দিনের সূর্য থিমে যান'
                    : 'Switch to Daytime Sun theme'
                  : isBn
                  ? 'রাতের চাঁদ থিমে যান'
                  : 'Switch to Nighttime Moon theme'
              }
            >
              {isNight ? (
                <Moon className="w-3.5 h-3.5 text-amber-200 shrink-0" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              <span className="hidden md:inline">{isNight ? (isBn ? 'রাত' : 'Night') : isBn ? 'দিন' : 'Day'}</span>
            </button>
          )}

          {onToggleLanguage && (
            <button
              type="button"
              onClick={onToggleLanguage}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/16 backdrop-blur-md border border-slate-900/10 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isBn ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
            >
              <Globe className="w-3.5 h-3.5 text-[#0B5334] dark:text-[#BFE84C]" />
              <span>{isBn ? 'EN' : 'বাংলা'}</span>
            </button>
          )}

          {onOpenGuide && (
            <button
              id="navbar-rongu-guide-btn"
              type="button"
              onClick={onOpenGuide}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-500/12 dark:bg-emerald-400/15 hover:bg-emerald-500/20 dark:hover:bg-emerald-400/25 backdrop-blur-md border border-emerald-600/20 dark:border-[#BFE84C]/35 text-xs font-extrabold text-[#0B5334] dark:text-[#BFE84C] transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              title={isBn ? 'রঙ্গু পোর্টাল গাইড চালু করুন' : 'Start Rongu Portal Guide'}
            >
              <RonguAvatar alt="Rongu" className="w-5 h-5 shrink-0" />
              <span>{isBn ? 'রঙ্গু গাইড' : 'Guide'}</span>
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
              className="hidden sm:flex w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/16 backdrop-blur-md border border-slate-900/10 dark:border-white/15 transition-colors items-center justify-center cursor-pointer shrink-0"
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
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/16 backdrop-blur-md border border-slate-900/10 dark:border-white/15 transition-colors flex items-center justify-center cursor-pointer shrink-0"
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
