import React, { useState, useEffect } from 'react';
import {
  X,
  Globe,
  Check,
  Settings,
  MapPin,
  Bell,
  Smartphone,
  CheckCircle2,
  Info,
  Sun,
  Moon,
} from 'lucide-react';
import { Language } from '../types';
import { BANGLADESH_DISTRICTS, getDistrictNameBn } from '../data/bangladeshAgriData';
import { requestBrowserPushPermission } from '../utils/agronomicEngine';

export type AppTheme = 'light' | 'dark';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  currentDistrict?: string;
  onChangeDistrict?: (district: string) => void;
  theme?: AppTheme;
  onChangeTheme?: (theme: AppTheme) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  language,
  onChangeLanguage,
  currentDistrict = 'Rajshahi',
  onChangeDistrict,
  theme,
  onChangeTheme,
}) => {
  const isBn = language === 'bn';
  const [selectedDistrict, setSelectedDistrict] = useState(currentDistrict);
  const [weatherAlerts, setWeatherAlerts] = useState(true);
  const [offlineCache, setOfflineCache] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [localTheme, setLocalTheme] = useState<AppTheme>(() => {
    if (theme) return theme;
    try {
      const saved = localStorage.getItem('krishi_theme_v3');
      if (saved === 'dark' || saved === 'light') return saved;
      return document.documentElement.classList.contains('dark') ? 'dark' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    if (theme) {
      setLocalTheme(theme);
    }
  }, [theme]);

  useEffect(() => {
    setSelectedDistrict(currentDistrict);
  }, [currentDistrict]);

  if (!isOpen) return null;

  const activeTheme = theme ?? localTheme;

  const handleSelectTheme = (nextTheme: AppTheme) => {
    setLocalTheme(nextTheme);
    try {
      document.documentElement.classList.toggle('dark', nextTheme === 'dark');
      localStorage.setItem('krishi_theme_v3', nextTheme);
    } catch (e) {
      console.warn(e);
    }
    onChangeTheme?.(nextTheme);
  };

  const handleSave = () => {
    if (onChangeDistrict && selectedDistrict !== currentDistrict) {
      onChangeDistrict(selectedDistrict);
    }
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-slate-950/55 backdrop-blur-md animate-in fade-in duration-200 pt-safe pb-safe">
      <div
        className="w-full max-w-md glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="glass-hero-emerald text-white p-4 sm:p-5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-emerald-400/25 rounded-full blur-xl pointer-events-none" />

          <div className="flex items-center space-x-2.5 relative z-10">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center backdrop-blur-sm">
              <Settings className="w-5 h-5 text-[#D8E9A8]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                {isBn ? 'অ্যাপ সেটিংস ও থিম' : 'App Settings & Appearance'}
              </h2>
              <p className="text-[11px] text-emerald-100/90">
                {isBn ? 'ডার্ক মোড, ভাষা ও পছন্দ অনুযায়ী অ্যাপ সাজান' : 'Customize dark mode, language & preferences'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer relative z-10"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto">
          {/* SECTION 0: APPEARANCE / DARK MODE TOGGLE */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-1.5 uppercase tracking-wide">
                {activeTheme === 'dark' ? (
                  <Moon className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-600" />
                )}
                <span>{isBn ? 'থিম ও ডার্ক মোড (Dark Mode)' : 'Appearance & Dark Mode'}</span>
              </label>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {activeTheme === 'dark'
                  ? isBn
                    ? 'ডার্ক মোড চালু'
                    : 'Dark Active'
                  : isBn
                  ? 'লাইট মোড চালু'
                  : 'Light Active'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                id="theme-option-light"
                type="button"
                onClick={() => handleSelectTheme('light')}
                className={`p-3 rounded-2xl border transition-all flex flex-col items-start text-left relative cursor-pointer ${
                  activeTheme === 'light'
                    ? 'border-emerald-600 bg-emerald-500/14 backdrop-blur-md shadow-sm ring-2 ring-emerald-500/25'
                    : 'glass-panel-subtle hover:bg-white/75 dark:hover:bg-white/10'
                }`}
              >
                {activeTheme === 'light' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center mb-1.5 text-amber-600 dark:text-amber-300">
                  <Sun className="w-4 h-4" />
                </div>
                <span className="text-sm font-black text-slate-900 dark:text-slate-100">
                  {isBn ? 'লাইট গ্লাস' : 'Light Glass'}
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {isBn ? 'দিনের উজ্জ্বল গ্লাস ভিউ' : 'Bright frosted daylight'}
                </span>
              </button>

              <button
                id="theme-option-dark"
                type="button"
                onClick={() => handleSelectTheme('dark')}
                className={`p-3 rounded-2xl border transition-all flex flex-col items-start text-left relative cursor-pointer ${
                  activeTheme === 'dark'
                    ? 'border-emerald-400 bg-emerald-500/18 backdrop-blur-md shadow-sm ring-2 ring-emerald-400/25'
                    : 'glass-panel-subtle hover:bg-white/75 dark:hover:bg-white/10'
                }`}
              >
                {activeTheme === 'dark' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <div className="w-8 h-8 rounded-xl bg-slate-900/80 border border-emerald-400/35 flex items-center justify-center mb-1.5 text-emerald-300">
                  <Moon className="w-4 h-4" />
                </div>
                <span className="text-sm font-black text-slate-900 dark:text-slate-100">
                  {isBn ? 'ডার্ক মোড' : 'Dark Glass'}
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {isBn ? 'রাতের আরামদায়ক ডার্ক গ্লাস' : 'Obsidian frosted night'}
                </span>
              </button>
            </div>
          </div>

          {/* SECTION 1: LANGUAGE SELECTION */}
          <div className="space-y-2.5 pt-3 border-t border-slate-200/60 dark:border-white/15">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-1.5 uppercase tracking-wide">
                <Globe className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>{isBn ? 'অ্যাপের ভাষা পরিবর্তন (Language)' : 'App Language (ভাষা)'}</span>
              </label>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {language === 'bn' ? 'বাংলা সক্রিয়' : 'English Active'}
              </span>
            </div>

            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {isBn
                ? 'ভাষা নির্বাচন করুন। নির্বাচন করার সাথে সাথে পুরো সাইটের সকল লেখা পরিবর্তিত হবে।'
                : 'Select your preferred language. Switching changes the entire site instantly.'}
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onChangeLanguage('bn')}
                className={`p-3 rounded-2xl border transition-all flex flex-col items-start text-left relative cursor-pointer ${
                  language === 'bn'
                    ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-500/12 dark:bg-emerald-500/18 backdrop-blur-md shadow-sm ring-2 ring-emerald-500/20'
                    : 'glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/10'
                }`}
              >
                {language === 'bn' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <span className="text-xl mb-1">🇧🇩</span>
                <span className="text-sm font-black text-slate-900 dark:text-slate-100">বাংলা (Bangla)</span>
                <span className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  পুরো অ্যাপটি বাংলায় দেখুন
                </span>
              </button>

              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`p-3 rounded-2xl border transition-all flex flex-col items-start text-left relative cursor-pointer ${
                  language === 'en'
                    ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-500/12 dark:bg-emerald-500/18 backdrop-blur-md shadow-sm ring-2 ring-emerald-500/20'
                    : 'glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/10'
                }`}
              >
                {language === 'en' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <span className="text-xl mb-1">🌐</span>
                <span className="text-sm font-black text-slate-900 dark:text-slate-100">English</span>
                <span className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  View entire app in English
                </span>
              </button>
            </div>
          </div>

          {/* SECTION 2: FARMER DISTRICT PREFERENCE */}
          <div className="space-y-2 pt-3 border-t border-slate-200/60 dark:border-white/15">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-1.5 uppercase tracking-wide">
              <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{isBn ? 'আপনার জেলা (Location / District)' : 'Default District & Region'}</span>
            </label>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {isBn
                ? 'নির্বাচিত জেলার ভিত্তিতে নাসা স্যাটেলাইট আবহাওয়া ও বাজারদর স্বয়ংক্রিয়ভাবে আপডেট হবে।'
                : 'NASA satellite feeds and wholesale market prices sync automatically to this district.'}
            </p>

            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
            >
              {BANGLADESH_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {isBn ? `${getDistrictNameBn(d)} (${d})` : d}
                </option>
              ))}
            </select>
          </div>

          {/* SECTION 3: QUICK PREFERENCES */}
          <div className="space-y-2.5 pt-3 border-t border-slate-200/60 dark:border-white/15">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-1.5 uppercase tracking-wide">
              <Settings className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{isBn ? 'স্মার্ট নোটিফিকেশন ও ডেটা' : 'Preferences & Data Sync'}</span>
            </label>

            <div className="space-y-2">
              <label className="flex items-center justify-between p-3 glass-panel-subtle rounded-2xl cursor-pointer hover:bg-white/75 dark:hover:bg-white/10 transition-colors">
                <div className="flex items-center space-x-2.5">
                  <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                      {isBn ? 'ঝড় ও অতিবৃষ্টি সতর্কবার্তা' : 'Severe Weather & Storm Alerts'}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {isBn ? 'আবহাওয়ার আকস্মিক পরিবর্তনের অ্যালার্ট' : 'Instant alerts for critical weather shifts'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={weatherAlerts}
                  onChange={async (e) => {
                    const checked = e.target.checked;
                    setWeatherAlerts(checked);
                    if (checked) {
                      await requestBrowserPushPermission();
                    }
                  }}
                  className="rounded text-emerald-700 focus:ring-emerald-600 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 glass-panel-subtle rounded-2xl cursor-pointer hover:bg-white/75 dark:hover:bg-white/10 transition-colors">
                <div className="flex items-center space-x-2.5">
                  <Smartphone className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                      {isBn ? 'অফলাইন স্যাটেলাইট ডেটা ক্যাশ' : 'Offline Satellite Caching'}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {isBn ? 'দুর্বল ইন্টারনেটেও গুরুত্বপূর্ণ তথ্য দেখুন' : 'Quick access even on slow field connections'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={offlineCache}
                  onChange={(e) => setOfflineCache(e.target.checked)}
                  className="rounded text-emerald-700 focus:ring-emerald-600 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Quick Notice */}
          <div className="p-3 bg-amber-500/10 dark:bg-amber-500/15 backdrop-blur-md border border-amber-300/60 dark:border-amber-400/30 rounded-2xl flex items-start space-x-2 text-[11px] text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 text-amber-700 dark:text-amber-300 flex-shrink-0 mt-0.5" />
            <span>
              {isBn
                ? 'ডার্ক মোড ও ভাষা পরিবর্তন করলে পুরো অ্যাপ তাৎক্ষণিকভাবে আপডেট হবে।'
                : 'Changing dark mode or language updates the entire application immediately.'}
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md border-t border-white/70 dark:border-white/15 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {isBn ? 'বাতিল' : 'Cancel'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 glass-hero-emerald hover:brightness-110 active:scale-95 text-white font-bold rounded-xl text-xs transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap"
          >
            {savedSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#D8E9A8]" />
                <span>{isBn ? 'সংরক্ষিত হয়েছে!' : 'Saved!'}</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 text-[#D8E9A8]" />
                <span>{isBn ? 'প্রয়োগ করুন' : 'Apply & Save'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
