import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  CloudRain,
  Thermometer,
  Calendar,
  MapPin,
  Loader2,
  Info,
  ChevronRight,
  TrendingUp,
  RotateCw,
} from 'lucide-react';
import { Language, PredictionResult } from '../types';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import { DynamicIconPic } from './DynamicIconPic';
import { toBnDigits } from '../utils/agronomicEngine';

interface RiskPredictorCardProps {
  language: Language;
  userDistrict?: string;
  onNavigateToCropGuide?: (cropId: string) => void;
  onOpenChatWithTopic?: (topic: string) => void;
}

// Dynamic real-time date helpers
export const getTodayDateString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatDisplayDate = (dateStr: string, isBengali: boolean): string => {
  try {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return dateStr;

    if (isBengali) {
      const monthsBn = [
        'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
        'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
      ];
      return `${toBnDigits(d)} ${monthsBn[m - 1]}, ${toBnDigits(y)}`;
    } else {
      const monthsEn = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
      ];
      return `${d} ${monthsEn[m - 1]}, ${y}`;
    }
  } catch {
    return dateStr;
  }
};

const getCropImage = (cropName: string): string => {
  const lower = (cropName || '').toLowerCase();
  if (lower.includes('potato') || lower.includes('আলু')) {
    return '/images/crop_potato.jpg';
  }
  if (lower.includes('maize') || lower.includes('corn') || lower.includes('ভুট্টা')) {
    return '/images/crop_maize.jpg';
  }
  if (lower.includes('jute') || lower.includes('পাট')) {
    return '/images/crop_jute.jpg';
  }
  if (lower.includes('mustard') || lower.includes('সরিষা')) {
    return '/images/crop_mustard.jpg';
  }
  if (lower.includes('wheat') || lower.includes('গম')) {
    return '/images/crop_wheat.jpg';
  }
  return '/images/crop_rice.jpg';
};

const getCropDisplayName = (cropName: string, isBengali: boolean): string => {
  const lower = (cropName || '').toLowerCase();
  if (lower.includes('maize') || lower.includes('corn')) {
    return isBengali ? 'ভুট্টা (Maize)' : 'Maize / Corn';
  }
  if (lower.includes('jute')) {
    return isBengali ? 'পাট (Golden Fiber Jute)' : 'Jute (Golden Fiber)';
  }
  if (lower.includes('mustard')) {
    return isBengali ? 'সরিষা (Mustard)' : 'Mustard Seed';
  }
  if (lower.includes('boro')) {
    return isBengali ? 'বোরো ধান (Boro Rice)' : 'Boro Rice';
  }
  if (lower.includes('aman') || lower.includes('rice') || lower.includes('ধান')) {
    return isBengali ? 'রোপা আমন ধান (Aman Rice)' : 'Transplanted Aman Rice';
  }
  if (lower.includes('wheat') || lower.includes('গম')) {
    return isBengali ? 'উচ্চফলনশীল গম (Wheat)' : 'Wheat (BARI Gom-33)';
  }
  if (lower.includes('potato') || lower.includes('আলু')) {
    return isBengali ? 'গোল আলু (Potato)' : 'Potato';
  }
  return cropName;
};

const getCropGuideId = (cropName: string): string => {
  const lower = (cropName || '').toLowerCase();
  if (lower.includes('maize') || lower.includes('corn')) return 'corn';
  if (lower.includes('wheat')) return 'wheat';
  if (lower.includes('potato')) return 'potato';
  return 'rice';
};

const parseNullableNumber = (val: unknown): number | null =>
  typeof val === 'number' && Number.isFinite(val) ? val : null;

export const RiskPredictorCard: React.FC<RiskPredictorCardProps> = ({
  language,
  userDistrict = 'Rajshahi',
  onNavigateToCropGuide,
  onOpenChatWithTopic,
}) => {
  const isBn = language === 'bn';
  const todayStr = getTodayDateString();

  const [district, setDistrict] = useState<string>(userDistrict);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [loading, setLoading] = useState<boolean>(false);
  const [slowLoading, setSlowLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);

  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSlowTimer = () => {
    if (slowTimerRef.current) {
      clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    setSlowLoading(false);
  };

  useEffect(() => {
    return () => clearSlowTimer();
  }, []);

  const fetchPrediction = async (targetDistrict: string, targetDate: string) => {
    setLoading(true);
    setErrorMsg(null);
    clearSlowTimer();
    slowTimerRef.current = setTimeout(() => {
      setSlowLoading(true);
    }, 5000);

    const formattedDate = targetDate.replace(/-/g, '').trim();

    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          district: targetDistrict,
          date: formattedDate,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status: ${response.status}`);
      }

      const result = await response.json();
      if (result?.success && result?.data && result.data.risk && result.data.best_crop) {
        const d = result.data;
        const resolvedMode: 'actual' | 'climatology' | 'fallback' | undefined =
          d.mode === 'actual' || d.mode === 'climatology' || d.mode === 'fallback'
            ? d.mode
            : result.source === 'agro_engine_fallback'
            ? 'fallback'
            : undefined;

        const nextPred = {
          risk: String(d.risk),
          best_crop: String(d.best_crop),
          mode: resolvedMode,
          yearsAveraged: typeof d.years_averaged === 'string' ? d.years_averaged : undefined,
          precip_7d: parseNullableNumber(d.precip_7d),
          temp_7d_avg: parseNullableNumber(d.temp_7d_avg),
          precipitation: parseNullableNumber(d.precipitation),
          temperature: parseNullableNumber(d.temperature),
          risk_confidence: parseNullableNumber(d.risk_confidence),
          isFallback: resolvedMode === 'fallback' || result.source === 'agro_engine_fallback',
        };
        setPrediction(nextPred);
        try {
          localStorage.setItem(
            `krishi_last_risk_${targetDistrict.toLowerCase()}`,
            JSON.stringify({ savedAt: new Date().toISOString(), date: formattedDate, prediction: nextPred })
          );
        } catch {
          // ignore storage quota errors
        }
      } else {
        throw new Error(result?.error || 'Invalid response structure');
      }
    } catch {
      let restored = false;
      try {
        const cachedRaw = localStorage.getItem(`krishi_last_risk_${targetDistrict.toLowerCase()}`);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached?.prediction?.risk && cached?.prediction?.best_crop) {
            setPrediction({ ...cached.prediction, isFallback: true, mode: 'fallback' });
            setErrorMsg(
              isBn
                ? 'লাইভ সার্ভার অনুপলব্ধ — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে। কোনো অনুমানকৃত বা ভুয়া মান যোগ করা হয়নি।'
                : 'Live server unavailable — showing your last saved reading. No fabricated values are shown.'
            );
            restored = true;
          }
        }
      } catch {
        // ignore cache parse errors
      }
      if (!restored) {
        setPrediction(null);
        setErrorMsg(
          isBn
            ? 'লাইভ NASA POWER পূর্বাভাস এই মুহূর্তে পাওয়া যাচ্ছে না। কোনো ভুয়া তথ্য দেখানো হচ্ছে না—অনুগ্রহ করে পরে আবার চেষ্টা করুন।'
            : 'Live NASA POWER risk model is currently unavailable. No fabricated weather or risk values are shown—please retry shortly.'
        );
      }
    } finally {
      clearSlowTimer();
      setLoading(false);
    }
  };

  useEffect(() => {
    const today = getTodayDateString();
    setSelectedDate(today);
    if (userDistrict && userDistrict !== district) {
      setDistrict(userDistrict);
      fetchPrediction(userDistrict, today);
    } else {
      fetchPrediction(district, today);
    }
  }, [userDistrict]);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchPrediction(district, selectedDate);
  };

  const getRiskDetails = (riskStr: string) => {
    const lower = riskStr.toLowerCase();
    if (lower.includes('high') || lower.includes('উচ্চ') || lower.includes('severe')) {
      return {
        badgeColor: 'bg-red-100/80 dark:bg-red-500/20 text-red-800 dark:text-red-200 border-red-300 dark:border-red-400/40 backdrop-blur-sm',
        cardBg: 'from-red-50/80 to-orange-50/75 dark:from-red-500/18 dark:to-orange-500/10 border-red-200/80 dark:border-red-400/35 backdrop-blur-md',
        icon: <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />,
        labelEn: 'Drought/Heat risk: High',
        labelBn: 'খরা/তাপ ঝুঁকি: উচ্চ',
        descEn:
          'Very little rain in the last 7 days or high temperatures. Plan irrigation and use mulching to retain soil moisture.',
        descBn:
          'গত ৭ দিনে বৃষ্টি খুব কম বা তাপমাত্রা বেশি। সেচের ব্যবস্থা রাখুন এবং মালচিং করে মাটির আর্দ্রতা ধরে রাখুন।',
      };
    } else if (
      lower.includes('moderate') ||
      lower.includes('medium') ||
      lower.includes('মাঝারি')
    ) {
      return {
        badgeColor: 'bg-amber-100/80 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-400/40 backdrop-blur-sm',
        cardBg: 'from-amber-50/80 to-yellow-50/75 dark:from-amber-500/18 dark:to-yellow-500/10 border-amber-200/80 dark:border-amber-400/35 backdrop-blur-md',
        icon: <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
        labelEn: 'Drought/Heat risk: Medium',
        labelBn: 'খরা/তাপ ঝুঁকি: মাঝারি',
        descEn: 'Below-normal rain or slightly high heat. Monitor soil moisture regularly.',
        descBn: 'বৃষ্টি কম বা তাপ সামান্য বেশি। মাটির আর্দ্রতা নিয়মিত পর্যবেক্ষণ করুন।',
      };
    } else {
      return {
        badgeColor: 'bg-emerald-100/80 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-400/40 backdrop-blur-sm',
        cardBg: 'from-emerald-50/80 to-teal-50/75 dark:from-emerald-500/18 dark:to-teal-500/10 border-emerald-200/80 dark:border-emerald-400/35 backdrop-blur-md',
        icon: <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
        labelEn: 'Drought/Heat risk: Low',
        labelBn: 'খরা/তাপ ঝুঁকি: কম',
        descEn: 'Rainfall and temperature are within normal range.',
        descBn: 'বৃষ্টি ও তাপমাত্রা স্বাভাবিক সীমার মধ্যে।',
      };
    }
  };

  const getDataSourceBadge = (mode?: 'actual' | 'climatology' | 'fallback', yearsAveraged?: string) => {
    if (mode === 'actual') {
      return {
        label: isBn ? 'NASA পর্যবেক্ষিত ডেটা' : 'NASA observed data',
        className: 'text-emerald-800 dark:text-emerald-300',
        tooltip: undefined,
      };
    }
    if (mode === 'climatology') {
      return {
        label: isBn ? '২০২০–২০২৫ NASA ডেটার গড়ের ভিত্তিতে অনুমান' : 'Estimate from 2020–2025 NASA averages',
        className: 'text-sky-800 dark:text-sky-300',
        tooltip: yearsAveraged ? (isBn ? `গড় করা বছর: ${yearsAveraged}` : `Years averaged: ${yearsAveraged}`) : undefined,
      };
    }
    if (mode === 'fallback') {
      return {
        label: isBn ? 'সর্বশেষ সংরক্ষিত তথ্য (অফলাইন)' : 'Last saved offline reading',
        className: 'text-amber-700 dark:text-amber-300',
        tooltip: undefined,
      };
    }
    return null;
  };

  const riskInfo = prediction ? getRiskDetails(prediction.risk) : null;
  const sourceBadge = prediction ? getDataSourceBadge(prediction.mode, prediction.yearsAveraged) : null;

  return (
    <section className="glass-panel rounded-3xl overflow-hidden mb-6">
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/70 dark:border-emerald-400/20 flex items-center justify-between bg-emerald-50/70 dark:bg-emerald-500/10 backdrop-blur-md">
        <div className="flex items-center space-x-2">
          <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
            {isBn ? 'কৃষি ঝুঁকি ও ফসল উপযুক্ততা' : 'Agriculture Risk & Crop Suitability'}
          </h2>
        </div>
      </div>

      <form onSubmit={handlePredict} className="p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="glass-panel-subtle rounded-2xl p-2.5 flex items-center space-x-2.5 border border-emerald-200/70 dark:border-emerald-400/30">
            <div className="w-9 h-9 rounded-xl glass-hero-emerald text-[#D8E9A8] flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                  {isBn ? 'নির্ধারিত এলাকা' : 'Location'}
                </span>
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {isBn ? 'সিঙ্কড' : 'Synced'}
                </span>
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-emerald-950 dark:text-emerald-200 truncate block mt-0.5">
                {isBn ? getDistrictNameBn(district) : district} {isBn ? 'জেলা' : 'District'}
              </span>
            </div>
          </div>

          <div className="glass-panel-subtle rounded-2xl p-2.5 flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-400/30 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <Calendar className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                  {isBn ? 'তারিখ' : 'Date'}
                </span>
                {selectedDate !== todayStr ? (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayStr)}
                    className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
                  >
                    {isBn ? 'আজকে ফিরুন' : 'Reset Today'}
                  </button>
                ) : (
                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {isBn ? 'আজকের লাইভ' : 'Live'}
                  </span>
                )}
              </div>
              <input
                id="risk-date-input"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer mt-0.5 font-mono-tabular dark:[color-scheme:dark]"
              />
            </div>
          </div>
        </div>

        <button
          id="risk-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white font-bold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center space-x-2 disabled:opacity-75 cursor-pointer text-xs sm:text-sm min-h-[42px] whitespace-nowrap"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#D8E9A8]" />
              <span>
                {slowLoading
                  ? isBn
                    ? 'সার্ভার জাগছে, কয়েক সেকেন্ড অপেক্ষা করুন...'
                    : 'Server is waking up, please wait...'
                  : isBn
                  ? `${district} জেলার ঝুঁকি বিশ্লেষণ হচ্ছে...`
                  : `Analyzing Climate Risk for ${district}...`}
              </span>
            </>
          ) : (
            <span>{isBn ? 'ঝুঁকি ও ফসল উপযুক্ততা আপডেট করুন' : 'Refresh Risk & Crop Analysis'}</span>
          )}
        </button>

        {errorMsg && (
          <div className="mt-3 p-3 bg-red-50/80 dark:bg-red-500/15 backdrop-blur-md border border-red-200/80 dark:border-red-400/35 rounded-xl text-red-800 dark:text-red-200 text-xs flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center space-x-2 min-w-0 flex-1">
              <Info className="w-4 h-4 flex-shrink-0 text-red-600 dark:text-red-400" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchPrediction(district, selectedDate)}
              disabled={loading}
              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-red-100/80 dark:bg-red-500/25 hover:bg-red-200 dark:hover:bg-red-500/35 text-red-900 dark:text-red-100 font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{isBn ? 'পুনরায় চেষ্টা করুন' : 'Retry'}</span>
            </button>
          </div>
        )}
      </form>

      {loading && !prediction && (
        <div className="p-4 sm:p-5 border-t border-slate-200/70 dark:border-emerald-400/20 bg-white/40 dark:bg-white/[0.03] space-y-3 animate-pulse">
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {slowLoading
                ? isBn
                  ? 'সার্ভার জাগছে, কয়েক সেকেন্ড অপেক্ষা করুন...'
                  : 'Server is waking up, please wait...'
                : isBn
                ? 'আবহাওয়া ও ফসলের তথ্য লোড হচ্ছে...'
                : 'Loading climate risk and crop suitability...'}
            </span>
          </div>
          <div className="h-24 rounded-2xl bg-slate-100/80 dark:bg-white/10" />
          <div className="h-28 rounded-2xl bg-slate-100/80 dark:bg-white/10" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div className="h-14 rounded-2xl bg-slate-100/80 dark:bg-white/10" />
            <div className="h-14 rounded-2xl bg-slate-100/80 dark:bg-white/10" />
            <div className="h-14 rounded-2xl bg-slate-100/80 dark:bg-white/10" />
            <div className="h-14 rounded-2xl bg-slate-100/80 dark:bg-white/10" />
          </div>
        </div>
      )}

      {prediction && riskInfo && (
        <div className="p-4 sm:p-5 border-t border-slate-200/70 dark:border-emerald-400/20 bg-white/40 dark:bg-white/[0.03] space-y-4">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {isBn ? 'বিশ্লেষণ ফলাফল' : 'Prediction Results'} ({district.toUpperCase()}, {formatDisplayDate(selectedDate, isBn)})
            </span>
            {sourceBadge && (
              <div className="flex flex-col items-end gap-0.5">
                <span
                  title={sourceBadge.tooltip}
                  className={`text-[11px] font-semibold ${sourceBadge.className}`}
                >
                  {sourceBadge.label}
                </span>
                {prediction.mode === 'climatology' && (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isBn ? 'এটি আবহাওয়ার পূর্বাভাস নয়, মৌসুমি প্রবণতা' : 'Seasonal trend, not a weather forecast'}
                    {prediction.yearsAveraged ? ` (${prediction.yearsAveraged})` : ''}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className={`p-4 rounded-2xl border bg-gradient-to-br ${riskInfo.cardBg} transition-all`}>
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex items-center space-x-2.5 min-w-0">
                {riskInfo.icon}
                <div className="min-w-0">
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
                    {isBn ? 'খরা ও তাপ ঝুঁকি মূল্যায়ন' : 'Drought / Heat Risk Assessment'}
                  </div>
                  <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                    {isBn ? riskInfo.labelBn : riskInfo.labelEn}
                  </div>
                </div>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border flex-shrink-0 ${riskInfo.badgeColor}`}>
                {prediction.risk}
              </span>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {isBn ? riskInfo.descBn : riskInfo.descEn}
            </p>
          </div>

          <div className="glass-panel-subtle rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-28 h-28 rounded-2xl overflow-hidden bg-white/60 dark:bg-white/10 flex-shrink-0 relative border border-slate-200/70 dark:border-emerald-400/25 shadow-sm">
              <img
                src={getCropImage(prediction.best_crop)}
                alt="Recommended Crop"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/crop_rice.jpg';
                }}
              />
              <span className="absolute bottom-1.5 right-1.5 bg-black/55 backdrop-blur-md text-white text-[9px] px-1.5 py-0.5 rounded-md font-bold">
                {isBn ? 'উপযুক্ত' : 'Best'}
              </span>
            </div>

            <div className="flex-1 w-full text-left">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center space-x-1.5 text-xs text-emerald-800 dark:text-emerald-300 font-bold uppercase tracking-wider">
                  <TrendingUp className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{isBn ? 'প্রস্তাবিত সেরা ফসল' : 'Recommended Best Crop'}</span>
                </div>
                {prediction.mode !== 'climatology' &&
                  prediction.risk_confidence !== null &&
                  prediction.risk_confidence !== undefined && (
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 font-mono-tabular flex-shrink-0">
                      {isBn ? 'মডেল নিশ্চয়তা' : 'Score'}: {Number(prediction.risk_confidence.toFixed(3))}
                    </span>
                  )}
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {getCropDisplayName(prediction.best_crop, isBn)}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {isBn
                  ? 'এই মৌসুম ও ভৌগোলিক অঞ্চলের আর্দ্রতা, সৌর বিকিরণ ও তাপমাত্রার জন্য সর্বোচ্চ উৎপাদনশীল।'
                  : 'Tailored for current soil moisture, temperature threshold, and regional agro-ecological zone.'}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateToCropGuide?.(getCropGuideId(prediction.best_crop))}
                  className="text-xs font-bold text-emerald-900 dark:text-emerald-200 hover:text-emerald-950 dark:hover:text-white flex items-center space-x-1 bg-emerald-50/80 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 px-3 py-1.5 rounded-xl border border-emerald-200/80 dark:border-emerald-400/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isBn ? 'চাষপদ্ধতি দেখুন' : 'View Cultivation Guide'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenChatWithTopic?.(
                      isBn
                        ? `${getDistrictNameBn(district)} জেলায় ${getCropDisplayName(prediction.best_crop, true)} চাষপদ্ধতি ও সার ব্যবস্থাপনা সম্পর্কে বিস্তারিত পরামর্শ দিন।`
                        : `Give me cultivation and fertilizer tips for ${prediction.best_crop} in ${district}`
                    )
                  }
                  className="text-xs font-semibold text-slate-700 dark:text-slate-100 hover:text-slate-900 dark:hover:text-white flex items-center space-x-1 bg-white/70 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 border border-slate-200/80 dark:border-white/15 px-3 py-1.5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isBn ? 'এআই পরামর্শ' : 'Ask AI'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="glass-panel-subtle p-3 rounded-2xl flex items-center space-x-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-50/80 dark:bg-sky-500/15 flex items-center justify-center flex-shrink-0 p-1 border border-sky-200/80 dark:border-sky-400/30 overflow-hidden">
                <DynamicIconPic name="rain" alt="Rainfall" className="w-full h-full object-cover rounded-md" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block leading-tight truncate">
                  {isBn ? '৭ দিনের বৃষ্টি' : '7-Day Rain'}
                </span>
                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono-tabular block leading-tight mt-0.5 truncate">
                  {prediction.precip_7d !== null && prediction.precip_7d !== undefined ? (
                    <>
                      {prediction.precip_7d.toFixed(1)}{' '}
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">mm</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>

            <div className="glass-panel-subtle p-3 rounded-2xl flex items-center space-x-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-50/80 dark:bg-amber-500/15 flex items-center justify-center flex-shrink-0 p-1 border border-amber-200/80 dark:border-amber-400/30 overflow-hidden">
                <DynamicIconPic name="temperature" alt="Temperature" className="w-full h-full object-cover rounded-md" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block leading-tight truncate">
                  {isBn ? '৭ দিনের গড় তাপমাত্রা' : '7-Day Temp'}
                </span>
                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono-tabular block leading-tight mt-0.5 truncate">
                  {prediction.temp_7d_avg !== null && prediction.temp_7d_avg !== undefined ? (
                    <>
                      {prediction.temp_7d_avg.toFixed(1)}{' '}
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">°C</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>

            <div className="glass-panel-subtle p-3 rounded-2xl flex items-center space-x-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cyan-50/80 dark:bg-cyan-500/15 flex items-center justify-center flex-shrink-0 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-400/30">
                <CloudRain className="w-4 h-4 text-cyan-700 dark:text-cyan-300" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block leading-tight truncate">
                  {isBn ? 'দৈনিক বৃষ্টিপাত' : 'Daily Rain'}
                </span>
                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono-tabular block leading-tight mt-0.5 truncate">
                  {prediction.precipitation !== null && prediction.precipitation !== undefined ? (
                    <>
                      {prediction.precipitation.toFixed(1)}{' '}
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">mm</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>

            <div className="glass-panel-subtle p-3 rounded-2xl flex items-center space-x-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-rose-50/80 dark:bg-rose-500/15 flex items-center justify-center flex-shrink-0 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-400/30">
                <Thermometer className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block leading-tight truncate">
                  {isBn ? 'দৈনিক তাপমাত্রা' : 'Daily Temp'}
                </span>
                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono-tabular block leading-tight mt-0.5 truncate">
                  {prediction.temperature !== null && prediction.temperature !== undefined ? (
                    <>
                      {prediction.temperature.toFixed(1)}{' '}
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">°C</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
