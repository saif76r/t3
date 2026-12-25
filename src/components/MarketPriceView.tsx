import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Search, 
  MapPin, 
  TrendingUp, 
  TrendingDown, 
  Minus
} from 'lucide-react';
import { Language } from '../types';
import { BANGLADESH_DISTRICTS, INITIAL_MARKET_ITEMS, getDistrictNameBn } from '../data/bangladeshAgriData';

interface MarketPriceViewProps {
  language: Language;
  onBack: () => void;
  onOpenChatWithTopic?: (topic: string) => void;
}

export const MarketPriceView: React.FC<MarketPriceViewProps> = ({
  language,
  onBack,
  onOpenChatWithTopic,
}) => {
  const isBn = language === 'bn';
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Dhaka');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const categories = ['All', 'Rice', 'Wheat', 'Veg', 'Fruit', 'Spices'];

  const filteredItems = INITIAL_MARKET_ITEMS.filter((item) => {
    const matchCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchSearch =
      item.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nameBn.includes(searchQuery);
    return matchCategory && matchSearch;
  });

  return (
    <div className="space-y-4 pb-20">
      {/* Header */}
      <div className="flex items-center space-x-3 glass-hero-emerald text-white p-4 sm:p-5 rounded-3xl">
        <button
          type="button"
          onClick={onBack}
          className="p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors cursor-pointer border border-white/25"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-lg font-black">{isBn ? 'দৈনিক বাজার দর' : 'Commodity Market Rates'}</h2>
          <p className="text-xs text-emerald-100/90">
            {isBn ? 'পাইকারি আড়ত ও খুচরা বাজারের নির্ভরযোগ্য দর' : 'Real-time wholesale market prices in Bangladeshi Taka (Tk)'}
          </p>
        </div>
      </div>

      {/* District & Search Filter */}
      <div id="tour-market-filter-card" className="glass-panel p-4 sm:p-5 rounded-3xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
          <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
            <MapPin className="w-3.5 h-3.5 text-[#1E5128] dark:text-emerald-400 flex-shrink-0" />
            <span>{isBn ? 'বাজার এলাকা:' : 'Market Hub:'}</span>
          </div>
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="w-full sm:flex-1 glass-input rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            {BANGLADESH_DISTRICTS.map((dist) => (
              <option key={dist} value={dist}>
                {isBn ? `${getDistrictNameBn(dist)} পাইকারি বাজার (${dist})` : `${dist} Wholesale Market`}
              </option>
            ))}
          </select>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'পণ্যের নাম খুঁজুন (যেমন ধান, আলু, পেঁয়াজ)...' : 'Search commodity (e.g. Rice, Potato, Chili)...'}
            className="w-full glass-input rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        {/* Category Pills */}
        <div className="flex space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'glass-hero-emerald text-white shadow-sm'
                  : 'glass-panel-subtle text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/12'
              }`}
            >
              {cat === 'All' ? (isBn ? 'সব পণ্য' : 'All') : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Market Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filteredItems.map((item, idx) => (
          <div
            key={item.id}
            id={idx === 0 ? 'tour-market-first-card' : undefined}
            className="glass-panel rounded-2xl p-3.5 sm:p-4 flex items-center justify-between hover:bg-white/85 dark:hover:bg-white/10 hover:-translate-y-0.5 transition-all gap-2"
          >
            <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0 border border-white/80 dark:border-white/15 shadow-inner">
                <img
                  src={item.image}
                  alt={item.nameEn}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo.png';
                  }}
                />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                  {isBn ? item.nameBn : item.nameEn}
                </h4>
                <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium block truncate">
                  {selectedDistrict} {isBn ? 'বাজার' : 'Market'}
                </span>
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white font-mono-tabular">
                {item.price} <span className="text-xs font-bold text-[#1E5128] dark:text-emerald-300">Tk</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">{item.unit}</div>
              <div className="mt-0.5 flex items-center justify-end space-x-0.5 text-[10px] font-bold">
                {item.trend === 'up' && (
                  <span className="text-rose-600 dark:text-rose-400 flex items-center">
                    <TrendingUp className="w-3 h-3 mr-0.5" />
                    {isBn ? '+বৃদ্ধি' : '+Rise'}
                  </span>
                )}
                {item.trend === 'down' && (
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center">
                    <TrendingDown className="w-3 h-3 mr-0.5" />
                    {isBn ? '-হ্রাস' : '-Drop'}
                  </span>
                )}
                {item.trend === 'stable' && (
                  <span className="text-slate-500 dark:text-slate-400 flex items-center">
                    <Minus className="w-3 h-3 mr-0.5" />
                    {isBn ? 'স্থিতিশীল' : 'Stable'}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() =>
          onOpenChatWithTopic?.(
            isBn
              ? `${getDistrictNameBn(selectedDistrict)} জেলায় আমন ধান ও আলুর বাজারদরের পূর্বাভাস কী এবং ফসল বিক্রির সেরা সময় কখন?`
              : `What is the price forecast for Aman rice and potato in ${selectedDistrict}? When is the best time to sell?`
          )
        }
        className="w-full py-3.5 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-1.5 shadow-md cursor-pointer"
      >
        <span>{isBn ? 'বাজার পূর্বাভাস ও ফসল বিক্রির সেরা সময় জানুন' : 'Get Crop Selling Strategy & Price Forecast'}</span>
      </button>
    </div>
  );
};
