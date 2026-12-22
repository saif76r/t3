import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Search, 
  Calendar, 
  Droplet, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight,
  ShieldAlert,
  Sprout,
  PackageCheck,
  Wheat
} from 'lucide-react';
import { Language, CropGuide } from '../types';
import { BANGLADESH_CROPS } from '../data/bangladeshAgriData';

interface CropInfoViewProps {
  language: Language;
  onBack: () => void;
  selectedCropId?: string;
  onOpenChatWithTopic?: (topic: string) => void;
}

export const CropInfoView: React.FC<CropInfoViewProps> = ({
  language,
  onBack,
  selectedCropId,
  onOpenChatWithTopic,
}) => {
  const isBn = language === 'bn';
  const [activeCrop, setActiveCrop] = useState<CropGuide | null>(
    selectedCropId ? BANGLADESH_CROPS.find((c) => c.id === selectedCropId) || null : null
  );
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = [
    { id: 'All', labelEn: 'All Crops', labelBn: 'সকল ফসল' },
    { id: 'Cereals', labelEn: 'Cereals', labelBn: 'দানাশস্য' },
    { id: 'Vegetables', labelEn: 'Vegetables', labelBn: 'শাকসবজি' },
    { id: 'Cash Crops', labelEn: 'Cash Crops', labelBn: 'অর্থকরী' },
    { id: 'Oilseeds', labelEn: 'Oilseeds', labelBn: 'তেলবীজ' },
    { id: 'Fruits', labelEn: 'Fruits', labelBn: 'ফলমূল' },
    { id: 'Spices', labelEn: 'Spices', labelBn: 'মসলা' },
  ];

  const filteredCrops = BANGLADESH_CROPS.filter((crop) => {
    const matchSearch =
      crop.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      crop.nameBn.includes(searchTerm) ||
      crop.bestSeason.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchCategory = selectedCategory === 'All' || crop.category === selectedCategory;
    return matchSearch && matchCategory;
  });

  // If a crop is selected, show comprehensive detailed guide
  if (activeCrop) {
    return (
      <div className="space-y-4 pb-24">
        {/* Top Header */}
        <div className="flex items-center space-x-3 glass-hero-emerald text-white p-4 sm:p-5 rounded-3xl">
          <button
            type="button"
            onClick={() => setActiveCrop(null)}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors cursor-pointer border border-white/25"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-black truncate">{isBn ? activeCrop.nameBn : activeCrop.nameEn}</h2>
              {activeCrop.category && (
                <span className="text-[10px] bg-white/15 backdrop-blur-md border border-white/25 px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap">
                  {isBn ? (activeCrop.categoryBn || activeCrop.category) : activeCrop.category}
                </span>
              )}
            </div>
            <p className="text-xs text-emerald-100/90">{isBn ? 'পূর্ণাঙ্গ আধুনিক চাষ নির্দেশিকা ও রোগবালাই দমন' : 'Complete Cultivation & Pest Management Guide'}</p>
          </div>
        </div>

        {/* Hero Crop Photo */}
        <div className="relative rounded-3xl overflow-hidden h-52 sm:h-64 bg-slate-900 border border-slate-200 dark:border-emerald-500/20 shadow-lg">
          <img
            src={activeCrop.image}
            alt={activeCrop.nameEn}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/logo.png';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex flex-col justify-end p-4 sm:p-5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="glass-hero-emerald text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                {isBn ? 'উপযুক্ত মৌসুম: ' : 'Best Season: '} {isBn ? (activeCrop.bestSeasonBn || activeCrop.bestSeason) : activeCrop.bestSeason}
              </span>
              <span className="bg-black/45 backdrop-blur-md text-emerald-200 text-xs font-semibold px-2.5 py-1 rounded-full border border-white/20">
                {isBn ? 'বারি/ব্রি নির্দেশিত' : 'BARI / BRRI Standard'}
              </span>
            </div>
          </div>
        </div>

        {/* Cultivation Time Calendar */}
        <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#1E5128] dark:text-emerald-400" />
            <span>{isBn ? 'চাষের সঠিক সময়' : 'Optimal Cultivation Calendar'}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {activeCrop.cultivationTime.aus && (
              <div className="bg-emerald-50/75 dark:bg-emerald-500/12 backdrop-blur-md p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-400/25">
                <span className="text-xs font-bold text-[#1E5128] dark:text-emerald-300 block">{isBn ? 'আউশ / গ্রীষ্মকাল' : 'Aus / Summer'}</span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{isBn ? (activeCrop.cultivationTimeBn?.aus || activeCrop.cultivationTime.aus) : activeCrop.cultivationTime.aus}</span>
              </div>
            )}
            {activeCrop.cultivationTime.aman && (
              <div className="bg-green-50/75 dark:bg-emerald-500/12 backdrop-blur-md p-3 rounded-2xl border border-green-200/80 dark:border-emerald-400/25">
                <span className="text-xs font-bold text-[#1E5128] dark:text-emerald-300 block">{isBn ? 'রোপা আমন / বর্ষাকাল' : 'Aman / Monsoon'}</span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{isBn ? (activeCrop.cultivationTimeBn?.aman || activeCrop.cultivationTime.aman) : activeCrop.cultivationTime.aman}</span>
              </div>
            )}
            {activeCrop.cultivationTime.boro && (
              <div className="bg-teal-50/75 dark:bg-teal-500/12 backdrop-blur-md p-3 rounded-2xl border border-teal-200/80 dark:border-teal-400/25">
                <span className="text-xs font-bold text-[#1E5128] dark:text-teal-300 block">{isBn ? 'বোরো ও রবি মৌসুম' : 'Boro & Rabi Season'}</span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{isBn ? (activeCrop.cultivationTimeBn?.boro || activeCrop.cultivationTime.boro) : activeCrop.cultivationTime.boro}</span>
              </div>
            )}
            {activeCrop.cultivationTime.rabi && !activeCrop.cultivationTime.boro && (
              <div className="bg-amber-50/75 dark:bg-amber-500/12 backdrop-blur-md p-3 rounded-2xl border border-amber-200/80 dark:border-amber-400/25">
                <span className="text-xs font-bold text-amber-900 dark:text-amber-300 block">{isBn ? 'রবি (শীতকাল)' : 'Rabi Season'}</span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{isBn ? (activeCrop.cultivationTimeBn?.rabi || activeCrop.cultivationTime.rabi) : activeCrop.cultivationTime.rabi}</span>
              </div>
            )}
            {activeCrop.cultivationTime.kharif && (
              <div className="bg-lime-50/75 dark:bg-lime-500/12 backdrop-blur-md p-3 rounded-2xl border border-lime-200/80 dark:border-lime-400/25">
                <span className="text-xs font-bold text-lime-900 dark:text-lime-300 block">{isBn ? 'খরিপ মৌসুম' : 'Kharif Season'}</span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{isBn ? (activeCrop.cultivationTimeBn?.kharif || activeCrop.cultivationTime.kharif) : activeCrop.cultivationTime.kharif}</span>
              </div>
            )}
          </div>
        </div>

        {/* Soil & Seed Preparation */}
        <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sprout className="w-4 h-4 text-[#1E5128] dark:text-emerald-400" />
            <span>{isBn ? 'মাটি ও বীজ প্রস্তুতি' : 'Soil & Seed Preparation'}</span>
          </h3>
          <div className="space-y-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            <div className="p-3.5 glass-panel-subtle rounded-2xl">
              <strong className="text-slate-900 dark:text-white block mb-0.5">{isBn ? 'মাটির ধরন ও জমি তৈরি: ' : 'Soil Type & Preparation: '}</strong>
              <p className="text-slate-700 dark:text-slate-300">{isBn ? (activeCrop.soilBn || activeCrop.soil) : activeCrop.soil}</p>
            </div>
            <div className="p-3.5 glass-panel-subtle rounded-2xl">
              <strong className="text-slate-900 dark:text-white block mb-0.5">{isBn ? 'উন্নত জাত ও বীজ শোধন: ' : 'High-Yield Varieties & Seed Treatment: '}</strong>
              <p className="text-slate-700 dark:text-slate-300">{isBn ? (activeCrop.seedBn || activeCrop.seed) : activeCrop.seed}</p>
            </div>
          </div>
        </div>

        {/* Fertilizer & Water Management */}
        <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Droplet className="w-4 h-4 text-[#1E5128] dark:text-emerald-400" />
            <span>{isBn ? 'সারের মাত্রা ও সেচ ব্যবস্থাপনা' : 'Fertilizer & Irrigation Protocol'}</span>
          </h3>
          <div className="p-3.5 bg-amber-50/75 dark:bg-amber-500/12 backdrop-blur-md border border-amber-200/80 dark:border-amber-400/25 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-slate-100">
            <strong className="block text-amber-950 dark:text-amber-300 mb-1">{isBn ? 'সারের সুপারিশ (বিঘা/একর প্রতি): ' : 'Fertilizer Doses (per Acre): '}</strong>
            <p className="text-slate-800 dark:text-slate-200">{isBn ? (activeCrop.fertilizerBn || activeCrop.fertilizer) : activeCrop.fertilizer}</p>
          </div>
          <div className="p-3.5 bg-sky-50/75 dark:bg-sky-500/12 backdrop-blur-md border border-sky-200/80 dark:border-sky-400/25 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-slate-100">
            <strong className="block text-sky-950 dark:text-sky-300 mb-1">{isBn ? 'সেচ ও পানি নিষ্কাশন নিয়ম: ' : 'Irrigation & Drainage: '}</strong>
            <p className="text-slate-800 dark:text-slate-200">{isBn ? (activeCrop.waterManagementBn || activeCrop.waterManagement) : activeCrop.waterManagement}</p>
          </div>
        </div>

        {/* Pests & Diseases */}
        <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
          <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>{isBn ? 'প্রধান ক্ষতিকর পোকা ও রোগসমূহ' : 'Major Pests & Diseases'}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="p-3.5 rounded-2xl bg-rose-50/75 dark:bg-rose-500/12 backdrop-blur-md border border-rose-200/80 dark:border-rose-400/25">
              <span className="font-bold text-rose-950 dark:text-rose-300 block mb-1.5">{isBn ? 'প্রধান ক্ষতিকর পোকা' : 'Harmful Pests'}</span>
              <ul className="list-disc list-inside text-slate-800 dark:text-slate-200 space-y-1">
                {(isBn ? (activeCrop.pestsBn || activeCrop.pests) : activeCrop.pests).map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-2xl bg-orange-50/75 dark:bg-orange-500/12 backdrop-blur-md border border-orange-200/80 dark:border-orange-400/25">
              <span className="font-bold text-orange-950 dark:text-orange-300 block mb-1.5">{isBn ? 'প্রধান রোগ ও ছত্রাক' : 'Common Diseases'}</span>
              <ul className="list-disc list-inside text-slate-800 dark:text-slate-200 space-y-1">
                {(isBn ? (activeCrop.diseasesBn || activeCrop.diseases) : activeCrop.diseases).map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Integrated Prevention Tips */}
          {activeCrop.prevention && activeCrop.prevention.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-emerald-50/75 dark:bg-emerald-500/12 backdrop-blur-md border border-emerald-200/80 dark:border-emerald-400/25 mt-2">
              <span className="font-bold text-emerald-950 dark:text-emerald-300 block mb-1.5 flex items-center gap-1.5 text-xs sm:text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{isBn ? 'সমন্বিত রোগ ও পোকা দমন টিপস (IPM):' : 'Integrated Pest Management (IPM) Tips:'}</span>
              </span>
              <ul className="list-disc list-inside text-slate-800 dark:text-slate-200 text-xs sm:text-sm space-y-1">
                {(isBn ? (activeCrop.preventionBn || activeCrop.prevention) : activeCrop.prevention).map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Ask AI Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onOpenChatWithTopic?.(
                isBn
                  ? `বাংলাদেশে ${activeCrop.nameBn} ফসলের প্রধান পোকা ও রোগ থেকে সুরক্ষার জন্য সঠিক জৈব ও রাসায়নিক সমাধান জানান।`
                  : `Tell me how to protect my ${activeCrop.nameEn} crops from pests and diseases with exact organic and chemical solutions in Bangladesh.`
              )}
              className="w-full py-3 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-2 shadow-md cursor-pointer"
            >
              <span>{isBn ? `${activeCrop.nameBn} সুরক্ষায় এআই কৃষিবিদের সাথে কথা বলুন` : `Ask AI Agronomist for ${activeCrop.nameEn} Protection`}</span>
            </button>
          </div>
        </div>

        {/* Harvesting & Storage */}
        {(activeCrop.harvesting || activeCrop.storage) && (
          <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-[#1E5128] dark:text-emerald-400" />
              <span>{isBn ? 'ফসল কর্তন ও সংরক্ষণ' : 'Harvesting & Storage Protocol'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3.5 rounded-2xl bg-amber-50/75 dark:bg-amber-500/12 backdrop-blur-md border border-amber-200/80 dark:border-amber-400/25">
                <strong className="block text-amber-950 dark:text-amber-300 mb-1">{isBn ? 'ফসল তোলার সঠিক সময়:' : 'Optimal Harvest Time:'}</strong>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{isBn ? (activeCrop.harvestingBn || activeCrop.harvesting) : activeCrop.harvesting}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-teal-50/75 dark:bg-teal-500/12 backdrop-blur-md border border-teal-200/80 dark:border-teal-400/25">
                <strong className="block text-teal-950 dark:text-teal-300 mb-1">{isBn ? 'সংরক্ষণ ও গুদামজাতকরণ:' : 'Storage & Processing:'}</strong>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{isBn ? (activeCrop.storageBn || activeCrop.storage) : activeCrop.storage}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Crop Encyclopedia Main List View
  return (
    <div className="space-y-4 pb-24">
      {/* Header Banner */}
      <div className="flex items-center space-x-3 glass-hero-emerald text-white p-4 sm:p-5 rounded-3xl">
        <button
          type="button"
          onClick={onBack}
          className="p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors cursor-pointer border border-white/25"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-lg font-black">{isBn ? 'ফসলের তথ্য ভাণ্ডার' : 'Crop Cultivation Guides'}</h2>
          <p className="text-xs text-emerald-100/90">
            {isBn ? 'বাংলাদেশ কৃষি গবেষণা ইনস্টিটিউট (BARI) ও ব্রি (BRRI) ভিত্তিক ১২টি প্রধান ফসলের গাইড' : 'Standardized agricultural guidelines for Bangladesh major crops'}
          </p>
        </div>
      </div>

      <div id="tour-crops-search-filter" className="space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isBn ? 'ফসল খুঁজুন (যেমন ধান, গম, আলু, ভুট্টা, পাট, সরিষা)...' : 'Search crop (e.g. Rice, Wheat, Potato, Maize, Jute, Mustard)...'}
            className="w-full glass-input rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 shadow-xs"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isSelected 
                    ? 'glass-hero-emerald text-white shadow-sm' 
                    : 'glass-panel-subtle text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/12'
                }`}
              >
                {isBn ? cat.labelBn : cat.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Crop Count Counter */}
      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 px-1">
        <span className="font-mono-tabular font-semibold">{isBn ? `মোট ফসল: ${filteredCrops.length} টি` : `Showing ${filteredCrops.length} crops`}</span>
        {searchTerm && (
          <button 
            type="button" 
            onClick={() => setSearchTerm('')} 
            className="text-[#1E5128] dark:text-emerald-300 font-bold hover:underline cursor-pointer"
          >
            {isBn ? 'সার্চ ক্লিয়ার করুন' : 'Clear Search'}
          </button>
        )}
      </div>

      {/* Crops Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {filteredCrops.map((crop, idx) => (
          <div
            key={crop.id}
            id={idx === 0 ? 'tour-crops-first-card' : undefined}
            onClick={() => setActiveCrop(crop)}
            className="glass-panel rounded-2xl p-3.5 hover:bg-white/85 dark:hover:bg-white/10 hover:-translate-y-0.5 hover:border-emerald-400 dark:hover:border-emerald-400/50 transition-all cursor-pointer flex items-center space-x-3.5 group"
          >
            {/* Authentic Crop Photo Thumbnail */}
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0 border border-slate-200 dark:border-emerald-500/25 shadow-inner relative">
              <img
                src={crop.image}
                alt={crop.nameEn}
                className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-300"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
              {crop.category && (
                <span className="absolute top-1 left-1 bg-black/50 backdrop-blur-md text-[9px] text-white font-bold px-1.5 py-0.5 rounded">
                  {isBn ? (crop.categoryBn || crop.category) : crop.category}
                </span>
              )}
            </div>

            {/* Details */}
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-[#1E5128] dark:group-hover:text-emerald-300 transition-colors truncate">
                {isBn ? crop.nameBn : crop.nameEn}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1.5">
                  ({isBn ? crop.nameEn : crop.nameBn})
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">{isBn ? 'মৌসুম: ' : 'Season: '}</span>
                {isBn ? (crop.bestSeasonBn || crop.bestSeason) : crop.bestSeason}
              </p>
              <div className="mt-2 flex items-center text-[11px] font-bold text-[#1E5128] dark:text-emerald-300">
                <span>{isBn ? 'পূর্ণাঙ্গ গাইড দেখুন' : 'View Full Guide'}</span>
                <ChevronRight className="w-3.5 h-3.5 ml-0.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredCrops.length === 0 && (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <p className="text-slate-600 dark:text-slate-300 text-sm">{isBn ? 'কোনো ফসল খুঁজে পাওয়া যায়নি।' : 'No crops found matching your search.'}</p>
          <button
            type="button"
            onClick={() => { setSearchTerm(''); setSelectedCategory('All'); }}
            className="mt-3 text-xs font-bold text-[#1E5128] dark:text-emerald-300 hover:underline cursor-pointer"
          >
            {isBn ? 'সব ফসল দেখুন' : 'View all crops'}
          </button>
        </div>
      )}
    </div>
  );
};
