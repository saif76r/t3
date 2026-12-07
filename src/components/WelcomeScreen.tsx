import React from 'react';
import { 
  Check, 
  ArrowRight, 
  Globe2 
} from 'lucide-react';
import { Language } from '../types';
import sunnyCropImg from '../assets/images/weather_sunny_crop_field_1796649729242.jpg';

interface WelcomeScreenProps {
  language: Language;
  onSelectLanguage: (lang: Language) => void;
  onNext: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  onSelectLanguage,
  onNext,
}) => {
  const isBn = language === 'bn';

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#0A2E1C] flex flex-col justify-center items-center px-4 py-8 overflow-y-auto">
      {/* Live Scenic Paddy Field & Luminous Aurora Backdrop */}
      <img
        src={sunnyCropImg}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-65 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/55 via-teal-900/35 to-emerald-900/60 pointer-events-none" />
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-emerald-400/35 blur-3xl pointer-events-none" />
      <div className="absolute top-1/4 -right-24 w-96 h-96 rounded-full bg-lime-300/25 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-28 left-1/3 w-80 h-80 rounded-full bg-sky-300/30 blur-3xl pointer-events-none" />

      {/* Main Card Container */}
      <div className="relative z-10 w-full max-w-sm glass-modal rounded-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Brand Header */}
        <div className="glass-hero-emerald text-white pt-8 pb-7 px-6 text-center relative overflow-hidden rounded-t-3xl border-x-0 border-t-0">
          {/* Subtle Ambient Light Glows */}
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-[#4E9F3D]/30 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -left-8 -bottom-8 w-32 h-32 bg-[#D8E9A8]/25 rounded-full blur-2xl pointer-events-none" />

          {/* Circular Logo */}
          <div className="w-20 h-20 mx-auto rounded-full bg-white/95 backdrop-blur-md shadow-xl flex items-center justify-center mb-3 border-2 border-white/80 overflow-hidden">
            <img 
              src="/logo.png" 
              alt="Krishi Guide" 
              className="w-full h-full object-cover rounded-full scale-[1.24]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white">
            Krishi <span className="text-[#D8E9A8]">Guide</span>
          </h1>
          <p className="text-xs text-emerald-100/90 font-medium mt-1">
            {isBn 
              ? 'স্মার্ট কৃষি ও ক্লাইমেট প্ল্যাটফর্ম' 
              : 'Smart Agriculture & Climate Platform'}
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          
          {/* Section Heading */}
          <div className="text-center space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {isBn ? 'ভাষা নির্বাচন করুন' : 'Choose Your Language'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {isBn 
                ? 'আপনার সুবিধাজনক ভাষাটি বেছে নিন' 
                : 'Select your preferred app language'}
            </p>
          </div>

          {/* Language Selection Option Cards */}
          <div className="space-y-3">
            
            {/* Option 1: বাংলা (Bangla) */}
            <button
              type="button"
              id="lang-option-bn"
              onClick={() => onSelectLanguage('bn')}
              className={`w-full p-4 rounded-2xl text-left transition-all duration-150 flex items-center justify-between cursor-pointer backdrop-blur-md ${
                isBn
                  ? 'border-2 border-[#1E5128] dark:border-emerald-400 bg-emerald-500/12 dark:bg-emerald-500/20 shadow-sm ring-2 ring-[#1E5128]/15 dark:ring-emerald-400/25'
                  : 'glass-panel-subtle hover:bg-white/75 dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center space-x-3.5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base transition-colors ${
                  isBn ? 'glass-hero-emerald text-white shadow-xs' : 'bg-slate-900/5 dark:bg-white/10 border border-white/60 dark:border-white/20 text-slate-700 dark:text-slate-200'
                }`}>
                  বাং
                </div>
                <div>
                  <div className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                    বাংলা
                  </div>
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    Bangla
                  </span>
                </div>
              </div>

              {/* Radio Indicator */}
              <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all flex-shrink-0 ${
                isBn
                  ? 'border-[#1E5128] dark:border-emerald-400 bg-[#1E5128] dark:bg-emerald-500 text-white dark:text-slate-950 shadow-2xs'
                  : 'border-slate-300 dark:border-slate-500 bg-white/70 dark:bg-white/10'
              }`}>
                {isBn && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </button>

            {/* Option 2: English */}
            <button
              type="button"
              id="lang-option-en"
              onClick={() => onSelectLanguage('en')}
              className={`w-full p-4 rounded-2xl text-left transition-all duration-150 flex items-center justify-between cursor-pointer backdrop-blur-md ${
                !isBn
                  ? 'border-2 border-[#1E5128] dark:border-emerald-400 bg-emerald-500/12 dark:bg-emerald-500/20 shadow-sm ring-2 ring-[#1E5128]/15 dark:ring-emerald-400/25'
                  : 'glass-panel-subtle hover:bg-white/75 dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center space-x-3.5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base transition-colors ${
                  !isBn ? 'glass-hero-emerald text-white shadow-xs' : 'bg-slate-900/5 dark:bg-white/10 border border-white/60 dark:border-white/20 text-slate-700 dark:text-slate-200'
                }`}>
                  EN
                </div>
                <div>
                  <div className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                    English
                  </div>
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    English (US / Global)
                  </span>
                </div>
              </div>

              {/* Radio Indicator */}
              <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all flex-shrink-0 ${
                !isBn
                  ? 'border-[#1E5128] dark:border-emerald-400 bg-[#1E5128] dark:bg-emerald-500 text-white dark:text-slate-950 shadow-2xs'
                  : 'border-slate-300 dark:border-slate-500 bg-white/70 dark:bg-white/10'
              }`}>
                {!isBn && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </button>
          </div>

          {/* Continue Action Button */}
          <div className="pt-2">
            <button
              type="button"
              id="btn-welcome-next"
              onClick={onNext}
              className="w-full py-3.5 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white rounded-2xl text-sm font-bold transition-all duration-150 flex items-center justify-center space-x-2 cursor-pointer group whitespace-nowrap"
            >
              <span>{isBn ? 'এগিয়ে যান' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* Clean Helper Note */}
          <p className="text-[11px] text-slate-600 dark:text-slate-300 text-center flex items-center justify-center space-x-1 pt-1">
            <Globe2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
            <span>
              {isBn 
                ? 'সেটিংস থেকে যেকোনো সময় ভাষা পরিবর্তন করা যাবে' 
                : 'You can change your language anytime in settings'}
            </span>
          </p>
        </div>
      </div>

      {/* Subtle Footer Branding */}
      <p className="relative z-10 text-xs text-emerald-200/80 mt-4 text-center font-medium">
        Krishi Guide • Agro AI
      </p>
    </div>
  );
};
