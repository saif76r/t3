import React, { useState } from 'react';
import { 
  User, 
  MapPin, 
  Settings, 
  LogOut,
  Camera,
  Edit3,
  Activity,
  Leaf,
  Droplets,
  TrendingUp,
  Coins,
  Phone,
  ShieldCheck,
  Calculator,
  Plus
} from 'lucide-react';
import { Language, FarmerUser } from '../types';
import { ProfileEditModal } from './ProfileEditModal';
import { getDistrictLandData } from '../data/weatherData';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import { toBnDigits } from '../utils/agronomicEngine';

interface FarmerProfileViewProps {
  language: Language;
  user?: FarmerUser | null;
  onUpdateUser?: (updated: FarmerUser) => Promise<void> | void;
  onOpenChatWithTopic?: (topic: string) => void;
  onOpenSettings?: () => void;
  onLogout?: () => void;
  onNavigateToTab?: (tab: string) => void;
}

export const FarmerProfileView: React.FC<FarmerProfileViewProps> = ({
  language,
  user,
  onUpdateUser,
  onOpenChatWithTopic,
  onOpenSettings,
  onLogout,
  onNavigateToTab,
}) => {
  const isBn = language === 'bn';
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const displayName = user?.name || 'Md. Nasirul Islam';
  const displayDistrict = user?.district || 'Rajshahi';
  const displayLand = user?.landSize || '3.5';
  const displayExperience = user?.experienceYears || '12';
  const displayPhoto = user?.photoUrl || '';
  const displayBio = user?.bio || (isBn ? 'আধুনিক প্রযুক্তি ও সুষম সার ব্যবহারে সমৃদ্ধ পরিবেশবান্ধব খামার।' : 'Progressive farmer practicing modern climate-resilient agriculture.');

  const landData = getDistrictLandData(displayDistrict);
  // Format crops list display
  const primaryCropsList = user?.primaryCrops && user.primaryCrops.length > 0
    ? user.primaryCrops.map(c => {
        if (c === 'rice') return isBn ? 'আমন ধান' : 'Aman Rice';
        if (c === 'potato') return isBn ? 'আলু' : 'Potato';
        if (c === 'wheat') return isBn ? 'গম' : 'Wheat';
        if (c === 'maize') return isBn ? 'ভুট্টা' : 'Maize';
        if (c === 'jute') return isBn ? 'পাট' : 'Jute';
        if (c === 'mustard') return isBn ? 'সরিষা' : 'Mustard';
        if (c === 'chili') return isBn ? 'মরিচ' : 'Chili';
        if (c === 'tomato') return isBn ? 'টমেটো' : 'Tomato';
        if (c === 'eggplant') return isBn ? 'বেগুন' : 'Eggplant';
        if (c === 'mango') return isBn ? 'আম' : 'Mango';
        return c;
      }).join(', ')
    : (isBn ? 'আমন ধান ও আলু' : 'Aman Rice & Potato');

  const handleSaveProfile = async (updated: FarmerUser) => {
    if (onUpdateUser) {
      await onUpdateUser(updated);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Profile Card Header with Picture Upload & Edit Option */}
      <div id="tour-profile-header-card" className="glass-hero-emerald text-white p-5 sm:p-6 rounded-3xl relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-emerald-300/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-8 -top-8 w-28 h-28 bg-lime-300/10 rounded-full blur-xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center space-x-3.5">
            {/* Avatar with Camera badge */}
            <div className="relative group flex-shrink-0">
              <div 
                onClick={() => setIsEditModalOpen(true)}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-white/20 border-2 border-[#D8E9A8] p-0.5 flex items-center justify-center overflow-hidden text-white shadow-md cursor-pointer hover:border-white transition-all"
                title={isBn ? 'ছবি পরিবর্তন করতে ক্লিক করুন' : 'Click to change photo'}
              >
                {displayPhoto ? (
                  <img
                    src={displayPhoto}
                    alt={displayName}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <User className="w-9 h-9 text-[#D8E9A8]" />
                )}
              </div>

              {/* Quick Camera Overlay Button */}
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="absolute -bottom-1 -right-1 p-1.5 bg-[#D8E9A8] hover:bg-white text-[#1E5128] rounded-full shadow-md border-2 border-[#1E5128] transition-transform active:scale-90 cursor-pointer"
                title={isBn ? 'ছবি ও প্রোফাইল এডিট' : 'Edit Photo & Profile'}
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Name & Farmer Details */}
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-lg font-black text-white leading-tight">{displayName}</h2>
                <span className="bg-white/15 backdrop-blur-md border border-white/25 text-[10px] font-bold px-2.5 py-0.5 rounded-full text-emerald-100 flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3 text-[#D8E9A8]" />
                  <span>{isBn ? 'প্রগতিশীল কৃষক' : 'Verified Farmer'}</span>
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 flex items-center mt-0.5">
                <MapPin className="w-3.5 h-3.5 mr-1 text-[#D8E9A8] flex-shrink-0" />
                <span>{isBn ? `${getDistrictNameBn(displayDistrict)}, বাংলাদেশ` : `${displayDistrict}, Bangladesh`}</span>
              </p>
              <p className="text-[11px] text-emerald-100/85 mt-1 leading-snug">
                {isBn 
                  ? `মোট আবাদি জমি: ${displayLand} একর | চলতি ফসল: ${primaryCropsList}` 
                  : `Total Land: ${displayLand} Acres | Crops: ${primaryCropsList}`}
              </p>
            </div>
          </div>

          {/* Edit Profile Action Button */}
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="self-start sm:self-center px-3.5 py-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-md active:scale-95 text-white border border-white/25 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#D8E9A8]" />
            <span>{isBn ? 'প্রোফাইল এডিট করুন' : 'Edit Profile'}</span>
          </button>
        </div>

        {/* Farmer Bio / Farm Motto */}
        {displayBio && (
          <p className="text-xs text-emerald-50/95 italic bg-black/22 backdrop-blur-md px-3 py-2 rounded-xl mt-3 border border-white/20 relative z-10">
            "{displayBio}"
          </p>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-white/20 text-center text-xs relative z-10">
          <div>
            <span className="text-[10px] text-emerald-100/80 block">{isBn ? 'আবাদি জমি' : 'Land Size'}</span>
            <span className="font-bold text-sm text-white font-mono-tabular">{displayLand} {isBn ? 'একর' : 'Acres'}</span>
          </div>
          <div>
            <span className="text-[10px] text-emerald-100/80 block">{isBn ? 'খামার স্কোর' : 'Agri Score'}</span>
            <span className="font-bold text-sm text-[#D8E9A8] font-mono-tabular">{isBn ? '৯৪ / ১০০' : '94 / 100'}</span>
          </div>
          <div>
            <span className="text-[10px] text-emerald-100/80 block">{isBn ? 'কৃষি অভিজ্ঞতা' : 'Experience'}</span>
            <span className="font-bold text-sm text-white font-mono-tabular">{displayExperience} {isBn ? 'বছর' : 'Yrs'}</span>
          </div>
        </div>
      </div>

      {/* Smart Farm Health & Advisory Passbook */}
      <div id="tour-profile-health-card" className="glass-panel p-5 rounded-3xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/60 dark:border-white/15 pb-3 gap-2 flex-wrap">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-1.5">
              <Activity className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{isBn ? 'খামার স্বাস্থ্য ও ডিজিটাল পাসবুক' : 'Farm Health & Agro Passbook'}</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {isBn 
                ? `${displayDistrict} অঞ্চলের উপগ্রহ তথ্য ও মৃত্তিকা বিশ্লেষণ ভিত্তিক` 
                : `Based on satellite telemetry & soil parameters for ${displayDistrict}`}
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 flex-shrink-0" />
            <span>{isBn ? 'সক্রিয় পর্যবেক্ষণ' : 'Live Monitored'}</span>
          </span>
        </div>

        {/* 1. Satellite & Soil Vigor Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="p-3.5 bg-emerald-50/75 dark:bg-emerald-500/12 backdrop-blur-md border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl">
            <div className="flex items-center justify-between text-xs text-emerald-900 dark:text-emerald-200 font-medium mb-1.5">
              <span className="flex items-center">
                <Leaf className="w-3.5 h-3.5 mr-1 text-emerald-700 dark:text-emerald-400" />
                {isBn ? 'গাছের সতেজতা (NDVI)' : 'Canopy Vigor'}
              </span>
              <span className="font-bold font-mono-tabular">{landData.ndvi}</span>
            </div>
            <div className="w-full bg-emerald-200/70 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-700 dark:bg-emerald-400 h-full rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, Math.round(landData.ndvi * 100))}%` }}
              />
            </div>
            <span className="text-[10px] text-emerald-800 dark:text-emerald-300 font-semibold block mt-1.5 truncate">
              ✓ {isBn ? landData.ndviStatusBn : landData.ndviStatusEn}
            </span>
          </div>

          <div className="p-3.5 bg-sky-50/75 dark:bg-sky-500/12 backdrop-blur-md border border-sky-200/80 dark:border-sky-400/25 rounded-2xl">
            <div className="flex items-center justify-between text-xs text-sky-900 dark:text-sky-200 font-medium mb-1.5">
              <span className="flex items-center">
                <Droplets className="w-3.5 h-3.5 mr-1 text-sky-700 dark:text-sky-400" />
                {isBn ? 'মাটির আর্দ্রতা স্তর' : 'Soil Moisture'}
              </span>
              <span className="font-bold font-mono-tabular">
                {isBn ? `${toBnDigits(landData.soilMoisture)}%` : `${landData.soilMoisture}%`}
              </span>
            </div>
            <div className="w-full bg-sky-200/70 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-sky-600 dark:bg-sky-400 h-full rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, landData.soilMoisture)}%` }}
              />
            </div>
            <span className="text-[10px] text-sky-800 dark:text-sky-300 font-semibold block mt-1.5 truncate">
              ✓ {isBn ? landData.soilMoistureStatusBn : landData.soilMoistureStatusEn}
            </span>
          </div>

          <div className="p-3.5 bg-amber-50/75 dark:bg-amber-500/12 backdrop-blur-md border border-amber-200/80 dark:border-amber-400/25 rounded-2xl">
            <div className="flex items-center justify-between text-xs text-amber-900 dark:text-amber-200 font-medium mb-1.5">
              <span className="flex items-center">
                <TrendingUp className="w-3.5 h-3.5 mr-1 text-amber-700 dark:text-amber-400" />
                {isBn ? 'মৃত্তিকা গঠন ও NPK' : 'Soil & NPK Profile'}
              </span>
              <span className="font-bold text-[11px] truncate max-w-[90px]">
                {isBn ? landData.nitrogenBn : landData.nitrogenEn}
              </span>
            </div>
            <div className="w-full bg-amber-200/70 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div className="bg-amber-600 dark:bg-amber-400 h-full rounded-full w-[80%]"></div>
            </div>
            <span className="text-[10px] text-amber-800 dark:text-amber-300 font-semibold block mt-1.5 truncate">
              ✓ {isBn ? landData.soilTextureBn : landData.soilTextureEn}
            </span>
          </div>
        </div>

        {/* 2. Seasonal Advisory Box */}
        <div className="p-3.5 glass-panel-subtle rounded-2xl flex items-start space-x-3">
          <div className="p-2 glass-hero-emerald text-white rounded-xl flex-shrink-0 mt-0.5">
            <Leaf className="w-4 h-4 text-[#D8E9A8]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
              {isBn ? 'চলতি মৌসুমের অগ্রাধিকার পরামর্শ' : 'Current Seasonal Priority Advice'}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {isBn
                ? `আপনার ${displayDistrict} অঞ্চলের আবহাওয়া অনুযায়ী আগামী ৩ দিন শুষ্ক রোদ থাকবে। আমন ধান ও শাকসবজির জমিতে আগাছা পরিষ্কার করুন এবং অতিরিক্ত ইউরিয়া সার ব্যবহার পরিহার করে অনুমোদিত বালাই ব্যবস্থাপনা বজায় রাখুন।`
                : `Weather for ${displayDistrict} indicates 3 consecutive dry sunny days. Ideal window for weeding, checking light traps, and maintaining balanced top-dressing without excess nitrogen.`}
            </p>
          </div>
        </div>

        {/* 3. Farm Financial & Yield Projection Summary */}
        <div className="p-4 bg-emerald-50/75 dark:bg-emerald-500/12 backdrop-blur-md border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-emerald-950 dark:text-emerald-100 flex items-center">
              <Coins className="w-3.5 h-3.5 mr-1.5 text-emerald-700 dark:text-emerald-400" />
              {isBn ? 'খামার আর্থিক সারসংক্ষেপ (চলতি ফসল)' : 'Seasonal Farm Financial Snapshot'}
            </span>
            <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
              {isBn ? 'প্রাক্কলন' : 'Estimate'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="glass-panel-subtle p-2.5 rounded-xl">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{isBn ? 'বিনিয়োগ খরচ' : 'Input Cost'}</span>
              <span className="font-bold text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-mono-tabular">৳ ১২,৫০০</span>
              <span className="text-[9px] text-slate-400 block">{isBn ? 'প্রতি একর' : '/ Acre'}</span>
            </div>
            <div className="glass-panel-subtle p-2.5 rounded-xl">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{isBn ? 'সম্ভাব্য বিক্রয়' : 'Est. Revenue'}</span>
              <span className="font-bold text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-mono-tabular">৳ ২৮,৪০০</span>
              <span className="text-[9px] text-slate-400 block">{isBn ? 'প্রতি একর' : '/ Acre'}</span>
            </div>
            <div className="glass-panel-subtle p-2.5 rounded-xl">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{isBn ? 'প্রত্যাশিত লাভ' : 'Net Margin'}</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-mono-tabular">+৳ ১৫,৯০০</span>
              <span className="text-[9px] text-emerald-700 dark:text-emerald-300 font-mono-tabular block">{isBn ? '১২৭% মার্জিন' : '+127%'}</span>
            </div>
          </div>

          {/* Quick Tool Navigation Buttons */}
          <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-emerald-200/70 dark:border-emerald-400/20">
            <button
              type="button"
              onClick={() => onNavigateToTab?.('supplies')}
              className="py-2 px-2.5 glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/12 text-emerald-900 dark:text-emerald-200 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer whitespace-nowrap"
            >
              <Calculator className="w-3 h-3 text-emerald-700 dark:text-emerald-300" />
              <span>{isBn ? 'সার ও খরচ হিসাব' : 'Supplies Calculator'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab?.('market')}
              className="py-2 px-2.5 glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/12 text-emerald-900 dark:text-emerald-200 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer whitespace-nowrap"
            >
              <TrendingUp className="w-3 h-3 text-emerald-700 dark:text-emerald-300" />
              <span>{isBn ? 'লাইভ বাজারদর দেখুন' : 'Live Market Price'}</span>
            </button>
          </div>
        </div>

        {/* 4. Official Agri Hotline 16123 & Extension */}
        <div className="p-3.5 bg-amber-50/75 dark:bg-amber-500/12 backdrop-blur-md border border-amber-200/80 dark:border-amber-400/25 rounded-2xl flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-amber-950 dark:text-amber-100 block leading-tight">
                {isBn ? 'সরকারি কৃষি কল সেন্টার ১৬১২৩' : 'Govt. Agri Hotline 16123'}
              </span>
              <span className="text-[10px] text-amber-800 dark:text-amber-200/90 leading-tight">
                {isBn ? 'সরাসরি সরকারি কৃষি কর্মকর্তার সাথে কথা বলুন (টোল ফ্রি)' : 'Direct assistance from govt. agronomists'}
              </span>
            </div>
          </div>
          <a
            href="tel:16123"
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
          >
            {isBn ? 'কল করুন' : 'Call'}
          </a>
        </div>
      </div>

      {/* Farm Land Records (Plots) */}
      <div id="tour-profile-plots-card" className="glass-panel p-5 rounded-3xl space-y-3">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center justify-between">
          <span>{isBn ? 'আমার নিবন্ধিত ফসলি জমি' : 'My Registered Plots & Lands'}</span>
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="text-xs text-emerald-800 dark:text-emerald-300 font-bold hover:underline cursor-pointer flex items-center space-x-0.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'জমি সম্পাদনা' : 'Manage Land'}</span>
          </button>
        </h3>

        <div className="space-y-2.5 text-xs">
          <div className="p-3.5 glass-panel-subtle rounded-2xl flex justify-between items-center gap-2">
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 block">
                {isBn ? 'প্লট ক: প্রধান মাঠ' : 'Plot A: Main Field'}
              </span>
              <span className="text-slate-600 dark:text-slate-300">
                {displayLand} {isBn ? 'একর' : 'Acres'} — {primaryCropsList} | {displayDistrict}
              </span>
            </div>
            <span className="font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100/80 dark:bg-emerald-500/20 border border-emerald-200/80 dark:border-emerald-400/30 px-2.5 py-0.5 rounded-lg whitespace-nowrap">
              {isBn ? 'কুশি পর্যায়' : 'Tillering'}
            </span>
          </div>

          <div className="p-3.5 glass-panel-subtle rounded-2xl flex justify-between items-center gap-2">
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 block">
                {isBn ? 'প্লট খ: প্রদর্শনী প্লট ও সবজি' : 'Plot B: Demo & Vegetables'}
              </span>
              <span className="text-slate-600 dark:text-slate-300">
                ০.৫ {isBn ? 'একর — গোল আলু ও সরিষা' : 'Acres — Potato & Mustard'} | {isBn ? 'রবি প্রস্তুতি' : 'Rabi Prep'}
              </span>
            </div>
            <span className="font-bold text-amber-800 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-500/20 border border-amber-200/80 dark:border-amber-400/30 px-2.5 py-0.5 rounded-lg whitespace-nowrap">
              {isBn ? 'জমি তৈরি' : 'Land Prep'}
            </span>
          </div>
        </div>
      </div>

      {/* AI Advisory Call to Action */}
      <button
        type="button"
        onClick={() =>
          onOpenChatWithTopic?.(
            isBn
              ? `${getDistrictNameBn(displayDistrict)} জেলায় আমার ${toBnDigits(displayLand)} একর জমির জন্য মৌসুমভিত্তিক ফসল পরিকল্পনা ও সর্বোচ্চ লাভের এআই পরামর্শ দিন।`
              : `Analyze my ${displayLand}-acre farm in ${displayDistrict} and suggest a seasonal crop plan for maximum net profit`
          )
        }
        className="w-full py-3 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white rounded-2xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
      >
        <span>{isBn ? 'আমার খামারের জন্য এআই পরামর্শ নিন' : 'Request Personalized Agronomy Plan'}</span>
      </button>

      {/* Settings & Language */}
      {onOpenSettings && (
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full py-2.5 glass-panel hover:bg-white/85 dark:hover:bg-white/10 active:scale-[0.99] text-slate-800 dark:text-slate-100 rounded-2xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
        >
          <Settings className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          <span>{isBn ? 'অ্যাপ সেটিংস, ডার্ক মোড ও ভাষা' : 'Settings, Dark Mode & Language'}</span>
        </button>
      )}

      {/* Logout */}
      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2.5 bg-red-50/80 dark:bg-rose-500/15 backdrop-blur-md hover:bg-red-100 dark:hover:bg-rose-500/25 active:scale-[0.99] text-red-700 dark:text-rose-200 border border-red-200/80 dark:border-rose-400/30 rounded-2xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{isBn ? 'লগআউট করুন' : 'Log Out'}</span>
        </button>
      )}

      {/* Profile Edit Modal Dialog */}
      <ProfileEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        language={language}
        user={user}
        onSave={handleSaveProfile}
      />
    </div>
  );
};
