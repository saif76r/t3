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
      const toBnDigits = (num: number | string) =>
        String(num).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);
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

        setPrediction({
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
        });
      } else {
        throw new Error('Invalid response structure');
      }
    } catch {
      setPrediction(null);
      setErrorMsg(
        isBn
          ? 'পূর্বাভাস সার্ভার থেকে ডেটা আনা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Unable to fetch risk prediction from the server. Please try again.'
      );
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
        badgeColor: 'bg-red-100 text-red-800 border-red-300',
        cardBg: 'from-red-50 to-orange-50 border-red-200',
        icon: <AlertTriangle className="w-6 h-6 text-red-600 animate-pulse" />,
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
        badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
        cardBg: 'from-amber-50 to-yellow-50 border-amber-200',
        icon: <AlertCircle className="w-6 h-6 text-amber-600" />,
        labelEn: 'Drought/Heat risk: Medium',
        labelBn: 'খরা/তাপ ঝুঁকি: মাঝারি',
        descEn: 'Below-normal rain or slightly high heat. Monitor soil moisture regularly.',
        descBn: 'বৃষ্টি কম বা তাপ সামান্য বেশি। মাটির আর্দ্রতা নিয়মিত পর্যবেক্ষণ করুন।',
      };
    } else {
      return {
        badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        cardBg: 'from-emerald-50 to-green-50 border-emerald-200',
        icon: <CheckCircle2 className="w-6 h-6 text-emerald-600" />,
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
        className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        tooltip: undefined,
      };
    }
    if (mode === 'climatology') {
      return {
        label: isBn ? '২০২০–২০২৫ NASA ডেটার গড়ের ভিত্তিতে অনুমান' : 'Estimate from 2020–2025 NASA averages',
        className: 'bg-sky-50 text-sky-800 border-sky-200',
        tooltip: yearsAveraged ? (isBn ? `গড় করা বছর: ${yearsAveraged}` : `Years averaged: ${yearsAveraged}`) : undefined,
      };
    }
    if (mode === 'fallback') {
      return {
        label: isBn ? 'অফলাইন কৃষি মডেল হিসেব' : 'Offline agro-model estimate',
        className: 'bg-gray-200 text-gray-700 border-gray-300',
        tooltip: undefined,
      };
    }
    return null;
  };

  const riskInfo = prediction ? getRiskDetails(prediction.risk) : null;
  const sourceBadge = prediction ? getDataSourceBadge(prediction.mode, prediction.yearsAveraged) : null;

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-emerald-50/40">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <h2 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
            {isBn ? 'কৃষি ঝুঁকি ও ফসল উপযুক্ততা' : 'Agriculture Risk & Crop Suitability'}
          </h2>
        </div>
      </div>

      <form onSubmit={handlePredict} className="p-3 sm:p-4 bg-white space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-2.5 flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1E5128] text-[#D8E9A8] flex items-center justify-center flex-shrink-0 shadow-2xs">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">
                  {isBn ? 'নির্ধারিত এলাকা' : 'Location'}
                </span>
                <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                  {isBn ? 'সিঙ্কড' : 'Synced'}
                </span>
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-[#1E5128] truncate block mt-0.5">
                {isBn ? getDistrictNameBn(district) : district} {isBn ? 'জেলা' : 'District'}
              </span>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-gray-200/80 text-gray-700 flex items-center justify-center flex-shrink-0">
              <Calendar className="w-4 h-4 text-[#1E5128]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">
                  {isBn ? 'তারিখ' : 'Date'}
                </span>
                {selectedDate !== todayStr ? (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayStr)}
                    className="text-[9px] font-bold text-[#1E5128] hover:underline cursor-pointer"
                  >
                    {isBn ? 'আজকে ফিরুন' : 'Reset Today'}
                  </button>
                ) : (
                  <span className="text-[9px] font-semibold text-emerald-700">
                    {isBn ? 'আজকের লাইভ' : 'Live'}
                  </span>
                )}
              </div>
              <input
                id="risk-date-input"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm font-bold text-gray-900 focus:outline-none cursor-pointer mt-0.5"
              />
            </div>
          </div>
        </div>

        <button
          id="risk-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full bg-[#1E5128] hover:bg-[#163e1e] active:scale-[0.99] text-white font-bold py-2.5 px-4 rounded-xl shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-75 cursor-pointer text-xs sm:text-sm min-h-[40px]"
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
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center space-x-2 min-w-0 flex-1">
              <Info className="w-4 h-4 flex-shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchPrediction(district, selectedDate)}
              disabled={loading}
              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-900 font-bold transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{isBn ? 'পুনরায় চেষ্টা করুন' : 'Retry'}</span>
            </button>
          </div>
        )}
      </form>

      {loading && !prediction && (
        <div className="p-4 sm:p-5 border-t border-gray-100 bg-[#F5F7F8]/60 space-y-3 animate-pulse">
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-800">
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
          <div className="h-24 rounded-xl bg-gray-200/80" />
          <div className="h-28 rounded-xl bg-gray-200/80" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div className="h-14 rounded-xl bg-gray-200/80" />
            <div className="h-14 rounded-xl bg-gray-200/80" />
            <div className="h-14 rounded-xl bg-gray-200/80" />
            <div className="h-14 rounded-xl bg-gray-200/80" />
          </div>
        </div>
      )}

      {prediction && riskInfo && (
        <div className="p-4 sm:p-5 border-t border-gray-100 bg-[#F5F7F8]/60 space-y-4">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              {isBn ? 'বিশ্লেষণ ফলাফল' : 'Prediction Results'} ({district.toUpperCase()}, {formatDisplayDate(selectedDate, isBn)})
            </span>
            {sourceBadge && (
              <div className="flex flex-col items-end gap-0.5">
                <span
                  title={sourceBadge.tooltip}
                  className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${sourceBadge.className}`}
                >
                  {sourceBadge.label}
                </span>
                {prediction.mode === 'climatology' && (
                  <span className="text-[10px] text-gray-500">
                    {isBn ? 'এটি আবহাওয়ার পূর্বাভাস নয়, মৌসুমি প্রবণতা' : 'Seasonal trend, not a weather forecast'}
                    {prediction.yearsAveraged ? ` (${prediction.yearsAveraged})` : ''}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className={`p-4 rounded-xl border bg-gradient-to-br ${riskInfo.cardBg} transition-all`}>
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex items-center space-x-2.5 min-w-0">
                {riskInfo.icon}
                <div className="min-w-0">
                  <div className="text-xs text-gray-600 font-semibold">
                    {isBn ? 'খরা ও তাপ ঝুঁকি মূল্যায়ন' : 'Drought / Heat Risk Assessment'}
                  </div>
                  <div className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                    {isBn ? riskInfo.labelBn : riskInfo.labelEn}
                  </div>
                </div>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${riskInfo.badgeColor}`}>
                {prediction.risk}
              </span>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-gray-700 leading-relaxed">
              {isBn ? riskInfo.descBn : riskInfo.descEn}
            </p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-28 h-28 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 relative border border-gray-200 shadow-inner">
              <img
                src={getCropImage(prediction.best_crop)}
                alt="Recommended Crop"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/crop_rice.jpg';
                }}
              />
              <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] px-1.5 py-0.5 rounded font-bold shadow-xs">
                {isBn ? 'উপযুক্ত' : 'Best'}
              </span>
            </div>

            <div className="flex-1 w-full text-left">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center space-x-1.5 text-xs text-[#1E5128] font-bold uppercase tracking-wider">
                  <TrendingUp className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{isBn ? 'প্রস্তাবিত সেরা ফসল' : 'Recommended Best Crop'}</span>
                </div>
                {prediction.mode !== 'climatology' &&
                  prediction.risk_confidence !== null &&
                  prediction.risk_confidence !== undefined && (
                    <span className="text-[10px] font-bold bg-gray-100 text-gray-700 border border-gray-200 px-2 py-0.5 rounded-full flex-shrink-0">
                      {isBn ? 'মডেল নিশ্চয়তা' : 'Model score'} {Number(prediction.risk_confidence.toFixed(3))}
                    </span>
                  )}
              </div>
              <h3 className="text-lg font-black text-gray-900 mt-1">
                {getCropDisplayName(prediction.best_crop, isBn)}
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                {isBn
                  ? 'এই মৌসুম ও ভৌগোলিক অঞ্চলের আর্দ্রতা, সৌর বিকিরণ ও তাপমাত্রার জন্য সর্বোচ্চ উৎপাদনশীল।'
                  : 'Tailored for current soil moisture, temperature threshold, and regional agro-ecological zone.'}
              </p>

              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateToCropGuide?.(getCropGuideId(prediction.best_crop))}
                  className="text-xs font-bold text-[#1E5128] hover:text-[#163e1e] flex items-center space-x-0.5 bg-green-50 hover:bg-green-100 px-2.5 py-1 rounded-lg border border-green-200 transition-colors cursor-pointer"
                >
                  <span>{isBn ? 'চাষপদ্ধতি দেখুন' : 'View Cultivation Guide'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenChatWithTopic?.(`Give me cultivation and fertilizer tips for ${prediction.best_crop} in ${district}`)
                  }
                  className="text-xs font-semibold text-gray-600 hover:text-gray-900 flex items-center space-x-1 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  <span>{isBn ? 'এআই পরামর্শ' : 'Ask AI'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-gray-200 shadow-xs flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 p-0.5 border border-blue-100 overflow-hidden">
                <DynamicIconPic name="rain" alt="Rainfall" className="w-full h-full object-cover rounded-md" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-medium text-gray-500 block leading-tight truncate">
                  {isBn ? '৭ দিনের বৃষ্টি' : '7-Day Rain'}
                </span>
                <span className="text-xs sm:text-sm font-black text-gray-900 block leading-tight mt-0.5 truncate">
                  {prediction.precip_7d !== null && prediction.precip_7d !== undefined ? (
                    <>
                      {prediction.precip_7d.toFixed(1)}{' '}
                      <span className="text-[10px] font-normal text-gray-600">mm</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>

            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-gray-200 shadow-xs flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0 p-0.5 border border-amber-100 overflow-hidden">
                <DynamicIconPic name="temperature" alt="Temperature" className="w-full h-full object-cover rounded-md" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-medium text-gray-500 block leading-tight truncate">
                  {isBn ? '৭ দিনের গড় তাপমাত্রা' : '7-Day Temp'}
                </span>
                <span className="text-xs sm:text-sm font-black text-gray-900 block leading-tight mt-0.5 truncate">
                  {prediction.temp_7d_avg !== null && prediction.temp_7d_avg !== undefined ? (
                    <>
                      {prediction.temp_7d_avg.toFixed(1)}{' '}
                      <span className="text-[10px] font-normal text-gray-600">°C</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>

            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-gray-200 shadow-xs flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-cyan-50 flex items-center justify-center flex-shrink-0 text-cyan-700">
                <CloudRain className="w-4 h-4 text-cyan-600" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-medium text-gray-500 block leading-tight truncate">
                  {isBn ? 'দৈনিক বৃষ্টিপাত' : 'Daily Rain'}
                </span>
                <span className="text-xs sm:text-sm font-black text-gray-900 block leading-tight mt-0.5 truncate">
                  {prediction.precipitation !== null && prediction.precipitation !== undefined ? (
                    <>
                      {prediction.precipitation.toFixed(1)}{' '}
                      <span className="text-[10px] font-normal text-gray-600">mm</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>

            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-gray-200 shadow-xs flex items-center space-x-2 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-rose-50 flex items-center justify-center flex-shrink-0 text-rose-700">
                <Thermometer className="w-4 h-4 text-rose-600" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-medium text-gray-500 block leading-tight truncate">
                  {isBn ? 'দৈনিক তাপমাত্রা' : 'Daily Temp'}
                </span>
                <span className="text-xs sm:text-sm font-black text-gray-900 block leading-tight mt-0.5 truncate">
                  {prediction.temperature !== null && prediction.temperature !== undefined ? (
                    <>
                      {prediction.temperature.toFixed(1)}{' '}
                      <span className="text-[10px] font-normal text-gray-600">°C</span>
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
