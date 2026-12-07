import React, { useState } from 'react';
import { 
  Scan, 
  BookOpen, 
  FlaskRound as Flask, 
  CloudSun, 
  ShoppingBag, 
  TrendingUp, 
  Calculator, 
  Headphones, 
  ChevronRight,
  Settings,
  Satellite
} from 'lucide-react';
import { Language } from '../types';
import { DynamicIconPic } from './DynamicIconPic';
import { SettingsModal, AppTheme } from './SettingsModal';

interface HubViewProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onSelectService: (serviceId: string) => void;
  onOpenChat: () => void;
  currentDistrict?: string;
  onChangeDistrict?: (district: string) => void;
  theme?: AppTheme;
  onChangeTheme?: (theme: AppTheme) => void;
}

export const HubView: React.FC<HubViewProps> = ({
  language,
  onChangeLanguage,
  onSelectService,
  onOpenChat,
  currentDistrict = 'Rajshahi',
  onChangeDistrict,
  theme,
  onChangeTheme,
}) => {
  const isBn = language === 'bn';
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const services = [
    {
      id: 'disease',
      nameEn: 'Disease Detection',
      nameBn: 'রোগ শনাক্তকরণ',
      descEn: 'Instant AI leaf pathology diagnosis',
      descBn: 'ক্যামেরা দিয়ে পাতার রোগ শনাক্ত ও প্রতিকার',
      icon: <DynamicIconPic name="disease" alt="Disease" className="w-full h-full object-cover" />,
      color: 'bg-emerald-50 border-emerald-200',
    },
    {
      id: 'planting',
      nameEn: 'Planting Window & Climate',
      nameBn: 'রোপণ সময়সূচি ও জলবায়ু',
      descEn: '25-yr usable rain onset shift & farmer decision',
      descBn: 'কার্যকর বৃষ্টিপাত ও তাপমাত্রা শিফট (+১১ দিন বিশ্লেষণ)',
      icon: (
        <img
          src="/images/crop_rice.jpg"
          alt="রোপণ সময়সূচি"
          className="w-full h-full object-cover scale-105"
        />
      ),
      color: 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-400/40',
    },
    {
      id: 'crops',
      nameEn: 'Crop Information',
      nameBn: 'ফসলের তথ্য ভাণ্ডার',
      descEn: 'Guides for Rice, Wheat, Maize, Potato',
      descBn: 'ধান, গম, ভুট্টা, আলু চাষের পূর্ণাঙ্গ গাইডলাইন',
      icon: (
        <img
          src="/images/crop_rice.jpg"
          alt="Crop Information"
          className="w-full h-full object-cover"
        />
      ),
      color: 'bg-green-50 border-green-200',
    },
    {
      id: 'soil',
      nameEn: 'Soil Test & Health',
      nameBn: 'মাটি পরীক্ষা ও স্বাস্থ্য',
      descEn: 'Texture, pH, NPK balance analysis',
      descBn: 'মাটির ধরন ও সারের সঠিক অনুপাত যাচাই',
      icon: <DynamicIconPic name="soil" alt="Soil" className="w-full h-full object-cover" />,
      color: 'bg-amber-50 border-amber-200',
    },
    {
      id: 'weather',
      nameEn: 'Satellite Climate & Weather',
      nameBn: 'স্যাটেলাইট আবহাওয়া ও জলবায়ু',
      descEn: 'Agro-climatology & 7-day satellite forecast',
      descBn: 'বৃষ্টিপাত, তাপমাত্রা ও মাটির আর্দ্রতা রিপোর্ট',
      icon: (
        <div className="w-full h-full bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-white">
          <Satellite className="w-6 h-6 text-white stroke-[2.2]" />
        </div>
      ),
      color: 'bg-blue-50 border-blue-200',
    },
    {
      id: 'market',
      nameEn: 'Daily Market Prices',
      nameBn: 'দৈনিক বাজার দর',
      descEn: 'District wholesale rates in BDT',
      descBn: 'ধান, আলু, সবজি ও ফলের জেলাভিত্তিক বাজার দর',
      icon: <DynamicIconPic name="market" alt="Market" className="w-full h-full object-cover" />,
      color: 'bg-purple-50 border-purple-200',
    },
    {
      id: 'yield',
      nameEn: 'Yield Max Wizard',
      nameBn: 'ফলন বৃদ্ধি ক্যালকুলেটর',
      descEn: '5-step crop harvest optimizer',
      descBn: 'সর্বোচ্চ ফলন নিশ্চিতকরণ ও ঝুঁকি হ্রাস',
      icon: <DynamicIconPic name="yield" alt="Yield" className="w-full h-full object-cover" />,
      color: 'bg-teal-50 border-teal-200',
    },
    {
      id: 'supplies',
      nameEn: 'Supplies & Profit/Loss Calculator',
      nameBn: 'উপকরণ খরচ ও লাভ-ক্ষতি ক্যালকুলেটর',
      descEn: 'Fertilizer, seed, pesticide expenses & crop profit/loss',
      descBn: 'সার, কীটনাশক, বীজ ক্রয় ও ফসল বিক্রির লাভ-ক্ষতির হিসাব',
      icon: (
        <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white">
          <Calculator className="w-6 h-6 text-white stroke-[2.2]" />
        </div>
      ),
      color: 'bg-indigo-50 border-indigo-200',
    },
    {
      id: 'chat',
      nameEn: 'Gemini AI Agronomist',
      nameBn: 'এআই কৃষি বিশেষজ্ঞ',
      descEn: '24/7 dedicated agronomy consultation',
      descBn: 'ফসলের রোগ ও সারের বিষয়ে সরাসরি প্রশ্নোত্তর',
      icon: <DynamicIconPic name="bot" alt="AI Agronomist" className="w-full h-full object-cover" />,
      color: 'bg-yellow-50 border-yellow-200',
      action: onOpenChat,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Glass Hero Banner */}
      <div className="glass-hero-emerald text-white p-5 sm:p-6 rounded-3xl relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-36 h-36 bg-emerald-400/20 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-12 w-32 h-32 bg-lime-300/15 rounded-full blur-2xl pointer-events-none" />
        <h2 className="text-xl sm:text-2xl font-black relative z-10 tracking-tight">
          {isBn ? 'সার্ভিস ও ফিচারসমূহ' : 'Farmer Tools & Services Hub'}
        </h2>
        <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 relative z-10 max-w-2xl">
          {isBn
            ? 'ক্ষুদ্র কৃষকদের জন্য আধুনিক স্যাটেলাইট ও এআই প্রযুক্তি সেবা'
            : 'Access modern agro-intelligence, diagnostic tools, and advisory services.'}
        </p>
      </div>

      {/* Grid of Core Agricultural Services */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {services.map((item) => (
          <div
            key={item.id}
            onClick={() => {
              if (item.action) {
                item.action();
              } else {
                onSelectService(item.id);
              }
            }}
            className="glass-panel p-4 rounded-2xl hover:bg-white/65 dark:hover:bg-white/12 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 cursor-pointer flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/45 dark:bg-white/10 backdrop-blur-md flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform border border-white/75 dark:border-white/20 overflow-hidden">
                {item.icon}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 transition-colors truncate">
                  {isBn ? item.nameBn : item.nameEn}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug line-clamp-2">
                  {isBn ? item.descBn : item.descEn}
                </p>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 group-hover:translate-x-1 transition-all flex-shrink-0 ml-2" />
          </div>
        ))}
      </div>

      {/* Settings & Language Option */}
      <div
        id="bottom-settings-language-card"
        onClick={() => setIsSettingsOpen(true)}
        className="glass-panel p-4 rounded-2xl border border-emerald-400/35 hover:bg-white/90 dark:hover:bg-white/12 hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between group"
      >
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl glass-hero-emerald flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <Settings className="w-6 h-6 text-[#D8E9A8]" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 transition-colors truncate">
              {isBn ? 'সেটিংস, ডার্ক মোড ও ভাষা' : 'Settings, Dark Mode & Language'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug truncate">
              {isBn
                ? 'ডার্ক মোড, বাংলা/ইংরেজি ভাষা ও অ্যাপের পছন্দসমূহ পরিবর্তন করুন'
                : 'Toggle dark mode, English/Bangla & app preferences'}
            </p>
          </div>
        </div>

        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 group-hover:translate-x-1 transition-all flex-shrink-0 ml-2" />
      </div>

      {/* Full Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        language={language}
        onChangeLanguage={onChangeLanguage}
        currentDistrict={currentDistrict}
        onChangeDistrict={onChangeDistrict}
        theme={theme}
        onChangeTheme={onChangeTheme}
      />
    </div>
  );
};
