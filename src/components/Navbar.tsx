import React from 'react';
import { Bell, Globe, Bot, Settings, Sun, Moon } from 'lucide-react';
import { Language } from '../types';
import { RonguAvatar } from './RonguAvatar';

interface NavbarProps {
  language: Language;
  onToggleLanguage?: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenSettings?: () => void;
  onOpenChat: () => void;
  onOpenGuide?: () => void;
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
  isNight = false,
  onToggleDayNight,
}) => {
  const isBn = language === 'bn';

  return (
    <header className="sticky top-0 z-40 bg-[var(--kg-surface)] border-b border-[var(--kg-border)] text-[var(--kg-text)] pt-safe transition-colors duration-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Mark */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-10 h-10 rounded-full bg-white border border-[var(--kg-border)] overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/logo.png"
              alt="Krishi Guide Logo"
              className="w-full h-full object-cover rounded-full scale-[1.24]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
          <span className="font-bold text-[20px] tracking-tight text-[var(--kg-text)] leading-none whitespace-nowrap">
            Krishi <span className="text-[#1F6F50] dark:text-[#D9E8A0]">Guide</span>
          </span>
        </div>

        {/* Minimal Action Controls (single AI entry point, clean icon buttons) */}
        <div className="flex items-center gap-2 shrink-0">
          {onOpenGuide && (
            <button
              id="navbar-rongu-guide-btn"
              type="button"
              onClick={onOpenGuide}
              className="hidden sm:inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[var(--kg-surface-subtle)] hover:bg-[#1F6F50]/12 dark:hover:bg-[#D9E8A0]/18 text-[14px] font-semibold text-[#1F6F50] dark:text-[#D9E8A0] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
              title={isBn ? 'ঝুপু পোর্টাল গাইড চালু করুন' : 'Start Jhupu Portal Guide'}
            >
              <RonguAvatar alt="Jhupu" className="w-5 h-5 shrink-0" />
              <span>{isBn ? 'ঝুপু গাইড' : 'Jhupu Guide'}</span>
            </button>
          )}

          <button
            id="navbar-ai-assistant-btn"
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[#1F6F50] hover:bg-[#18583F] text-white text-[14px] font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
            title={isBn ? 'এআই কৃষিবিদকে জিজ্ঞাসা করুন' : 'Ask AI Agronomist'}
          >
            <Bot className="w-5 h-5 stroke-[1.75] text-[#D9E8A0] shrink-0" />
            <span className="hidden sm:inline">{isBn ? 'এআই কৃষিবিদ' : 'AI Agronomist'}</span>
          </button>

          <div className="flex items-center gap-1 pl-1">
            {onToggleDayNight && (
              <button
                id="navbar-day-night-toggle-btn"
                type="button"
                onClick={onToggleDayNight}
                className="w-10 h-10 rounded-full hover:bg-[var(--kg-surface-subtle)] text-[var(--kg-text-muted)] hover:text-[var(--kg-text)] transition-colors duration-200 flex items-center justify-center cursor-pointer shrink-0"
                aria-label={isNight ? (isBn ? 'হালকা থিম' : 'Light mode') : (isBn ? 'ডার্ক থিম' : 'Dark mode')}
                title={isNight ? (isBn ? 'দিনের থিমে যান' : 'Switch to Light theme') : (isBn ? 'রাতের থিমে যান' : 'Switch to Dark theme')}
              >
                {isNight ? (
                  <Sun className="w-5 h-5 stroke-[1.75] text-[#D9E8A0]" />
                ) : (
                  <Moon className="w-5 h-5 stroke-[1.75]" />
                )}
              </button>
            )}

            {onToggleLanguage && (
              <button
                type="button"
                onClick={onToggleLanguage}
                className="hidden md:inline-flex items-center gap-1.5 px-3 h-10 rounded-full hover:bg-[var(--kg-surface-subtle)] text-[14px] font-semibold text-[var(--kg-text-muted)] hover:text-[var(--kg-text)] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                title={isBn ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
              >
                <Globe className="w-5 h-5 stroke-[1.75]" />
                <span>{isBn ? 'EN' : 'বাংলা'}</span>
              </button>
            )}

            {onOpenSettings && (
              <button
                id="navbar-settings-btn"
                type="button"
                onClick={onOpenSettings}
                className="hidden sm:flex w-10 h-10 rounded-full hover:bg-[var(--kg-surface-subtle)] text-[var(--kg-text-muted)] hover:text-[var(--kg-text)] transition-colors duration-200 items-center justify-center cursor-pointer shrink-0"
                aria-label={isBn ? 'সেটিংস ও থিম' : 'Settings & Theme'}
                title={isBn ? 'সেটিংস ও থিম' : 'Settings & Theme'}
              >
                <Settings className="w-5 h-5 stroke-[1.75]" />
              </button>
            )}

            <button
              id="navbar-notifications-btn"
              type="button"
              onClick={onOpenNotifications}
              className="relative w-10 h-10 rounded-full hover:bg-[var(--kg-surface-subtle)] text-[var(--kg-text-muted)] hover:text-[var(--kg-text)] transition-colors duration-200 flex items-center justify-center cursor-pointer shrink-0"
              aria-label={isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
            >
              <Bell className="w-5 h-5 stroke-[1.75]" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-[#D97706] text-[11px] font-bold font-mono-tabular text-white leading-none ring-2 ring-[var(--kg-surface)]">
                  {unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
