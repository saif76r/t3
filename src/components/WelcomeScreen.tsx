import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Sprout,
  MapPin,
  Sun,
  Moon,
  Wheat,
  Globe2,
} from 'lucide-react';
import { Language } from '../types';
import { daySunnyCropImg, nightMoonCropImg } from '../utils/weatherTheme';

interface WelcomeScreenProps {
  language: Language;
  onSelectLanguage: (lang: Language) => void;
  onNext: () => void;
  isNight?: boolean;
  onToggleDayNight?: () => void;
}

const toBnDigits = (val: number | string) =>
  String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  onSelectLanguage,
  onNext,
  isNight = false,
  onToggleDayNight,
}) => {
  const isBn = language === 'bn';
  const [selectedSpot, setSelectedSpot] = useState<'rice' | 'wheat'>('wheat');

  const spotData =
    selectedSpot === 'wheat'
      ? {
          titleBn: 'ধান ও গমের মাঠ',
          titleEn: 'Wheat & Paddy Field',
          temp: 26,
          areaBn: '২.৫ একর',
          areaEn: '2.5 ac',
          yieldBn: '৪.৮ টন',
          yieldEn: '4.8 Tons',
          ageBn: '৪৪ দিন',
          ageEn: '44 Days',
        }
      : {
          titleBn: 'বোরো ধান জোন',
          titleEn: 'Boro Rice Zone',
          temp: 28,
          areaBn: '৩.২ একর',
          areaEn: '3.2 ac',
          yieldBn: '৬.১ টন',
          yieldEn: '6.1 Tons',
          ageBn: '৫২ দিন',
          ageEn: '52 Days',
        };

  const scenicImage = isNight ? nightMoonCropImg : daySunnyCropImg;

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#061A10] flex items-center justify-center sm:p-6">
      {/* Ambient Blurred Outer Backdrop on Desktop */}
      <img
        src={scenicImage}
        alt=""
        referrerPolicy="no-referrer"
        className="hidden sm:block absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-55 pointer-events-none"
      />
      <div className="hidden sm:block absolute inset-0 bg-[#05160E]/55 pointer-events-none" />

      {/* Main Full-Bleed Scenic Welcome Canvas (Full screen on mobile, crisp phone-ratio showcase on desktop) */}
      <div className="relative z-10 w-full min-h-screen sm:min-h-[760px] sm:max-w-[440px] sm:rounded-[38px] overflow-hidden flex flex-col justify-between shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)] sm:border sm:border-white/20">
        {/* Day Sun / Night Moon Crop Field Hero Photography */}
        <img
          src={scenicImage}
          alt={
            isNight
              ? isBn
                ? 'রাতের চাঁদ ও সবুজ ধানের ক্ষেত'
                : 'Crescent moon over green rice paddy fields'
              : isBn
              ? 'দিনের সূর্য ও সবুজ ধানের ক্ষেত'
              : 'Golden sun over green rice paddy fields'
          }
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
        />

        {/* Atmospheric Sky & Ground Contrast Scrims */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#0A1D2B]/65 via-transparent to-[#04120B]/92 pointer-events-none"
          aria-hidden="true"
        />

        {/* Dashed Plot Boundary Overlay Across the Crop Field (Matches Left Mockup) */}
        <svg
          viewBox="0 0 400 320"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-[18%] h-[36%] w-full pointer-events-none opacity-80"
          aria-hidden="true"
        >
          <path
            d="M -10 155 L 155 110 L 410 175"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.6"
            strokeDasharray="6 6"
          />
          <path
            d="M 155 110 L 125 260"
            fill="none"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.4"
            strokeDasharray="5 5"
          />
          <path
            d="M 15 225 L 250 185 L 405 240"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.4"
            strokeDasharray="5 5"
          />
        </svg>

        {/* TOP SECTION: Frosted Glass Telemetry Card */}
        <div className="relative z-10 px-4 pt-5 sm:pt-6 space-y-3">
          <div className="rounded-[26px] bg-white/12 backdrop-blur-xl border border-white/25 p-4 text-white shadow-[0_20px_44px_-16px_rgba(0,0,0,0.45)]">
            {/* Top Row: Crop Switcher + Live Temperature */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedSpot((s) => (s === 'wheat' ? 'rice' : 'wheat'))}
                className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                title={isBn ? 'ফসলের তথ্য পরিবর্তন করুন' : 'Switch crop preview'}
              >
                <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0 group-hover:bg-white/25 transition-colors">
                  <Wheat className="w-4 h-4 text-[#D8E9A8]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {isBn ? spotData.titleBn : spotData.titleEn}
                  </p>
                  <p className="text-[11px] text-emerald-100/85 truncate">
                    {isBn ? 'ট্যাপ করে পরিবর্তন করুন' : 'Tap to switch plot'}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-2xl font-light font-mono-tabular tracking-tight text-white">
                  {isBn ? `${toBnDigits(spotData.temp)}°C` : `${spotData.temp}°C`}
                </span>
                <button
                  type="button"
                  onClick={onToggleDayNight}
                  disabled={!onToggleDayNight}
                  title={isNight ? (isBn ? 'দিনের সূর্য থিম' : 'Daytime Sun') : isBn ? 'রাতের চাঁদ থিম' : 'Nighttime Moon'}
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isNight ? (
                    <Moon className="w-5 h-5 text-amber-200" />
                  ) : (
                    <Sun className="w-5 h-5 text-amber-300" />
                  )}
                </button>
              </div>
            </div>

            {/* Bottom 3 Frosted Glass Telemetry Sub-Tiles */}
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2.5">
                <span className="block text-[11px] text-white/80 font-medium">
                  {isBn ? 'জমি' : 'Area'}
                </span>
                <span className="block text-xs sm:text-sm font-bold font-mono-tabular text-white mt-0.5 truncate">
                  {isBn ? spotData.areaBn : spotData.areaEn}
                </span>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2.5">
                <span className="block text-[11px] text-white/80 font-medium">
                  {isBn ? 'সম্ভাব্য ফলন' : 'Yield'}
                </span>
                <span className="block text-xs sm:text-sm font-bold font-mono-tabular text-white mt-0.5 truncate">
                  {isBn ? spotData.yieldBn : spotData.yieldEn}
                </span>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2.5">
                <span className="block text-[11px] text-white/80 font-medium">
                  {isBn ? 'গাছের বয়স' : 'Plant Age'}
                </span>
                <span className="block text-xs sm:text-sm font-bold font-mono-tabular text-white mt-0.5 truncate">
                  {isBn ? spotData.ageBn : spotData.ageEn}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER SECTION: Floating Location Pin & Dashed Anchor on Field */}
        <div className="relative z-10 flex flex-col items-center justify-center my-auto py-8 pointer-events-none">
          <div className="inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-black/28 backdrop-blur-md border border-white/25 text-white shadow-xl">
            <span className="w-7 h-7 rounded-full bg-[#8AC926] text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
              <MapPin className="w-4 h-4 stroke-[2.5]" />
            </span>
            <span className="text-xs font-bold tracking-wide whitespace-nowrap">
              {isBn ? 'বাংলাদেশ · স্মার্ট কৃষি' : 'Bangladesh'}
            </span>
          </div>
          <div className="w-px h-14 border-l-2 border-dashed border-white/70" />
          <div className="w-8 h-8 rounded-full bg-[#8AC926]/28 border border-[#BFE84C]/60 flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-[#8AC926] ring-2 ring-white shadow-md" />
          </div>
        </div>

        {/* BOTTOM SECTION: Welcome Headline, Language Switcher & Get Started Pill Dock */}
        <div className="relative z-10 px-5 pb-6 pt-4 space-y-4">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-white leading-tight text-balance">
              {isBn ? 'স্বাগতম কৃষি গাইডে' : 'WELCOME TO KRISHI GUIDE'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85 font-medium max-w-xs mx-auto leading-relaxed">
              {isBn
                ? 'স্মার্ট এআই ও স্যাটেলাইটের সাহায্যে সহজেই ফসল চাষ, রোগ শনাক্ত ও ফলন পরিকল্পনা করুন।'
                : 'Plan, grow, and harvest your crops easily with smart AI and satellite intelligence.'}
            </p>
          </div>

          {/* Interactive Language Selection Segmented Control */}
          <div className="flex items-center justify-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/32 backdrop-blur-xl border border-white/22">
              <button
                type="button"
                id="lang-option-bn"
                onClick={() => onSelectLanguage('bn')}
                className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap min-h-[36px] ${
                  isBn
                    ? 'bg-[#8AC926] text-slate-950 shadow-sm'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                id="lang-option-en"
                onClick={() => onSelectLanguage('en')}
                className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap min-h-[36px] ${
                  !isBn
                    ? 'bg-[#8AC926] text-slate-950 shadow-sm'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Bottom Interactive Action Pill Dock (Matches Left Mockup Bottom) */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSelectLanguage(isBn ? 'en' : 'bn')}
              aria-label={isBn ? 'Switch to English' : 'বাংলায় দেখুন'}
              title={isBn ? 'Switch to English' : 'বাংলায় দেখুন'}
              className="w-12 h-12 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur-xl border border-white/25 text-white flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer"
            >
              {isBn ? <Globe2 className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </button>

            <button
              type="button"
              id="btn-welcome-next"
              onClick={onNext}
              className="flex-1 h-14 rounded-full bg-black/35 hover:bg-black/48 backdrop-blur-xl border border-white/25 p-1.5 pr-5 flex items-center justify-between text-white shadow-[0_14px_34px_rgba(0,0,0,0.45)] transition-all active:scale-[0.98] cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-full bg-[#8AC926] group-hover:bg-[#9BE030] text-slate-950 flex items-center justify-center shrink-0 shadow-md transition-colors">
                <Sprout className="w-5 h-5 stroke-[2.3]" />
              </span>

              <span className="text-sm font-extrabold tracking-wide whitespace-nowrap">
                {isBn ? 'শুরু করুন' : 'Get Started'}
              </span>

              <span className="flex items-center text-white/60 group-hover:text-[#BFE84C] group-hover:translate-x-0.5 transition-all">
                <ChevronRight className="w-4 h-4 -mr-2" />
                <ChevronRight className="w-4 h-4 -mr-2 opacity-75" />
                <ChevronRight className="w-4 h-4 opacity-50" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
