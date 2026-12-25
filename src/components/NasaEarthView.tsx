import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Satellite, 
  Droplets, 
  Thermometer, 
  CloudRain, 
  Leaf, 
  Layers, 
  MapPin, 
  Loader2
} from 'lucide-react';
import { Language } from '../types';
import { RiskPredictorCard } from './RiskPredictorCard';
import { PlantingWindowAdvisory } from './PlantingWindowAdvisory';
import { BangladeshDistrictMap } from './BangladeshDistrictMap';
import { MyFieldAerialCard } from './MyFieldAerialCard';
import { getDistrictLandData, getLiveDateDisplay } from '../data/weatherData';
import { useLiveWeather, useLiveGpsLocation } from '../utils/weatherClient';
import { resolveWeatherVisualTheme } from '../utils/weatherTheme';
import { BANGLADESH_DISTRICTS, getDistrictNameBn } from '../data/bangladeshAgriData';
import { DISTRICT_COORDINATES } from '../services/modisService';
import { toBnDigits } from '../utils/agronomicEngine';
import {
  BARC_CROPS,
  BarcCropId,
  getBarcSoilFertility,
  getBarcFertilizerRecommendation,
} from '../data/barcBrriData';
import {
  fetchModisDirectFromNasa,
  fetchImergDirectFromNasa,
  fetchPowerSurfaceDirect,
} from '../utils/nasaDirectClient';

interface LiveModisResponse {
  success: boolean;
  source: 'nasa_ornl_modis_live' | 'nasa_power_surface_live' | 'regional_fallback';
  district: string;
  coordinates?: { lat: number; lon: number };
  modis: {
    ndvi: number | null;
    ndviDate: string | null;
    ndviModisDate: string | null;
    ndviProduct: string;
    ndviStatusEn: string;
    ndviStatusBn: string;
    ndviValidPixels: number;
    lstCelsius: number | null;
    lstDate: string | null;
    lstModisDate: string | null;
    lstProduct: string;
    lstStatusEn: string;
    lstStatusBn: string;
    lstValidPixels: number;
    lstSource?: 'modis_mod11a2' | 'nasa_power_ts' | null;
    soilWetnessPct?: number | null;
    soilWetnessDate?: string | null;
    tile: string | null;
    provider: string;
  };
}

interface LiveImergResponse {
  success: boolean;
  source: 'nasa_gpm_imerg_live' | 'regional_fallback';
  district: string;
  imerg: {
    rainFall7dMm: number | null;
    latestDailyMm: number | null;
    latestDate: string | null;
    windowStart: string | null;
    windowEnd: string | null;
    product: string;
    provider: string;
  };
}

interface NasaEarthViewProps {
  language: Language;
  onBack: () => void;
  selectedDistrict?: string;
  onDistrictChange?: (district: string) => void;
  onOpenChatWithTopic?: (topic: string) => void;
  onNavigateToCropGuide?: (cropId: string) => void;
  initialTab?: 'risk' | 'planting' | 'land' | 'weather' | 'soil';
}

export const NasaEarthView: React.FC<NasaEarthViewProps> = ({
  language,
  onBack,
  selectedDistrict = 'Dhaka',
  onDistrictChange,
  onOpenChatWithTopic,
  onNavigateToCropGuide,
  initialTab = 'risk',
}) => {
  const isBn = language === 'bn';
  const [activeTab, setActiveTab] = useState<'risk' | 'land' | 'weather' | 'soil'>(
    initialTab === 'planting' ? 'risk' : (initialTab as 'risk' | 'land' | 'weather' | 'soil')
  );
  const [showPlantingAdvisory, setShowPlantingAdvisory] = useState<boolean>(initialTab === 'planting');

  // Interactive district selection that syncs with prop & live GPS
  const {
    gpsMode,
    gpsLocation,
    setManualDistrictMode,
  } = useLiveGpsLocation();
  const [currentDistrict, setCurrentDistrict] = useState<string>(selectedDistrict || 'Dhaka');

  const handleManualDistrictSelect = (nextDistrict: string) => {
    setManualDistrictMode();
    setCurrentDistrict(nextDistrict);
    onDistrictChange?.(nextDistrict);
  };

  // BARC Fertilizer Recommendation Guide (FRG) interactive crop & unit state
  const [barcCrop, setBarcCrop] = useState<BarcCropId>('aman');
  const [barcUnit, setBarcUnit] = useState<'bigha' | 'ha'>('bigha');

  useEffect(() => {
    if (gpsMode === 'gps' && gpsLocation?.nearestDistrict) {
      setCurrentDistrict(gpsLocation.nearestDistrict);
    } else if (selectedDistrict) {
      setCurrentDistrict(selectedDistrict);
    }
  }, [selectedDistrict, gpsMode, gpsLocation?.nearestDistrict]);

  // Live NASA MODIS Terra satellite state (MOD13Q1 250m NDVI + MOD11A2 1km LST)
  const [modisData, setModisData] = useState<LiveModisResponse | null>(null);
  const [powerSurface, setPowerSurface] = useState<LiveModisResponse | null>(null);
  const [isModisLoading, setIsModisLoading] = useState<boolean>(false);
  const [isTempLoading, setIsTempLoading] = useState<boolean>(false);

  // Live NASA GPM IMERG V07 precipitation state (7-day satellite rainfall)
  const [imergData, setImergData] = useState<LiveImergResponse | null>(null);
  const [isImergLoading, setIsImergLoading] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const cacheKey = `krishi_modis_live_v1_${currentDistrict.toLowerCase().trim()}`;

    // Restore recent cached live MODIS telemetry (< 6 hours) for instant display
    let hasWarmModisCache = false;
    try {
      const rawCache = localStorage.getItem(cacheKey);
      if (rawCache) {
        const parsed = JSON.parse(rawCache);
        if (parsed?.expiresAt > Date.now() && parsed?.payload?.modis) {
          setModisData(parsed.payload);
          hasWarmModisCache = parsed.payload?.modis?.ndvi !== null;
        } else {
          setModisData(null);
        }
      } else {
        setModisData(null);
      }
    } catch {
      setModisData(null);
    }
    setPowerSurface(null);

    // 1. Sub-second NASA POWER surface temperature (TS) & soil wetness (GWETTOP)
    const loadPowerSurface = async () => {
      setIsTempLoading(true);
      try {
        const powerRes = await fetchPowerSurfaceDirect(currentDistrict, controller.signal);
        if (active && powerRes) {
          setPowerSurface(powerRes);
        }
      } catch {
        // non-fatal
      } finally {
        if (active) {
          setIsTempLoading(false);
        }
      }
    };

    // 2. NASA ORNL DAAC MODIS (MOD13Q1 NDVI & MOD11A2 LST) with strict 5.2s hard cap
    const loadModis = async () => {
      if (!hasWarmModisCache) {
        setIsModisLoading(true);
      }
      const modisTimeoutController = new AbortController();
      const onParentAbort = () => modisTimeoutController.abort();
      controller.signal.addEventListener('abort', onParentAbort, { once: true });
      const hardCapTimer = setTimeout(() => modisTimeoutController.abort(), 5200);

      try {
        let resolved: LiveModisResponse | null = null;
        const startedAt = Date.now();
        try {
          const res = await fetch(
            `/api/nasa/modis?district=${encodeURIComponent(currentDistrict)}`,
            { signal: modisTimeoutController.signal }
          );
          if (res.ok) {
            const json: LiveModisResponse = await res.json();
            if (json?.source === 'nasa_ornl_modis_live' || json?.source === 'nasa_power_surface_live') {
              resolved = json;
            }
          }
        } catch (apiErr: any) {
          if (apiErr?.name === 'AbortError' && controller.signal.aborted) throw apiErr;
        }

        // Only try browser-direct ORNL if backend failed quickly (< 2.5s) and wasn't timed out by ORNL
        const elapsed = Date.now() - startedAt;
        if (
          (!resolved || resolved.modis?.ndvi === null) &&
          elapsed < 2500 &&
          active &&
          !modisTimeoutController.signal.aborted
        ) {
          const direct = await fetchModisDirectFromNasa(currentDistrict, modisTimeoutController.signal);
          if (direct) {
            resolved = direct;
          }
        }

        if (active && resolved?.modis) {
          setModisData(resolved);
          if (resolved.source === 'nasa_ornl_modis_live' && resolved.modis.ndvi !== null) {
            try {
              localStorage.setItem(
                cacheKey,
                JSON.stringify({ expiresAt: Date.now() + 6 * 60 * 60 * 1000, payload: resolved })
              );
            } catch {
              // ignore storage quota
            }
          }
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('[NasaEarthView] MODIS live fetch fallback:', err?.message);
        }
      } finally {
        clearTimeout(hardCapTimer);
        controller.signal.removeEventListener('abort', onParentAbort);
        if (active) {
          setIsModisLoading(false);
          setIsTempLoading(false);
        }
      }
    };

    const loadImerg = async () => {
      setIsImergLoading(true);
      try {
        let resolved: LiveImergResponse | null = null;
        try {
          const res = await fetch(
            `/api/nasa/imerg?district=${encodeURIComponent(currentDistrict)}`,
            { signal: controller.signal }
          );
          if (res.ok) {
            const json: LiveImergResponse = await res.json();
            if (json?.source === 'nasa_gpm_imerg_live') {
              resolved = json;
            }
          }
        } catch (apiErr: any) {
          if (apiErr?.name === 'AbortError') throw apiErr;
        }

        if (!resolved && active) {
          const direct = await fetchImergDirectFromNasa(currentDistrict, controller.signal);
          if (direct) {
            resolved = direct;
          }
        }

        if (active && resolved?.imerg) {
          setImergData(resolved);
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('[NasaEarthView] IMERG live fetch fallback:', err?.message);
        }
      } finally {
        if (active) {
          setIsImergLoading(false);
        }
      }
    };

    loadPowerSurface();
    loadModis();
    loadImerg();

    return () => {
      active = false;
      controller.abort();
    };
  }, [currentDistrict]);

  // Live real-time district / GPS weather (MET Norway / Open-Meteo / NASA POWER), land condition and soil telemetry
  const {
    weather,
    liveWeather,
    isLive: isWeatherLive,
    isLoading: isWeatherLoading,
    isGpsWeather,
  } = useLiveWeather(currentDistrict);
  const landData = getDistrictLandData(currentDistrict);
  const liveDate = getLiveDateDisplay(isBn);

  const isLiveModis = modisData?.source === 'nasa_ornl_modis_live';
  const liveNdvi = modisData?.modis?.ndvi !== null && modisData?.modis?.ndvi !== undefined ? modisData.modis.ndvi : null;

  const modisHasLst = modisData?.modis?.lstCelsius !== null && modisData?.modis?.lstCelsius !== undefined;
  const powerHasLst = powerSurface?.modis?.lstCelsius !== null && powerSurface?.modis?.lstCelsius !== undefined;
  const liveLst = modisHasLst
    ? modisData!.modis.lstCelsius
    : powerHasLst
    ? powerSurface!.modis.lstCelsius
    : null;
  const liveLstSource = modisHasLst
    ? modisData!.modis.lstSource || 'modis_mod11a2'
    : powerHasLst
    ? 'nasa_power_ts'
    : null;
  const liveLstDate = modisHasLst
    ? modisData!.modis.lstDate
    : powerHasLst
    ? powerSurface!.modis.lstDate
    : null;
  const liveLstStatusBn = modisHasLst
    ? modisData!.modis.lstStatusBn
    : powerHasLst
    ? powerSurface!.modis.lstStatusBn
    : landData.tempStatusBn;
  const liveLstStatusEn = modisHasLst
    ? modisData!.modis.lstStatusEn
    : powerHasLst
    ? powerSurface!.modis.lstStatusEn
    : landData.tempStatusEn;

  const liveSoilWetness =
    powerSurface?.modis?.soilWetnessPct ?? modisData?.modis?.soilWetnessPct ?? null;
  const liveSoilDate =
    powerSurface?.modis?.soilWetnessDate ?? modisData?.modis?.soilWetnessDate ?? null;
  const displaySoilMoisture = liveSoilWetness !== null ? liveSoilWetness : landData.soilMoisture;
  const displaySoilMoistureStatus =
    liveSoilWetness !== null
      ? liveSoilWetness < 30
        ? isBn
          ? 'কম (সেচ প্রয়োজন)'
          : 'Low (Irrigate)'
        : liveSoilWetness > 60
        ? isBn
          ? 'উচ্চ আর্দ্রতা'
          : 'High Moisture'
        : isBn
        ? 'পর্যাপ্ত আর্দ্রতা'
        : 'Optimal Moisture'
      : isBn
      ? landData.soilMoistureStatusBn
      : landData.soilMoistureStatusEn;

  const isLivePower = Boolean(powerHasLst || liveSoilWetness !== null || modisData?.source === 'nasa_power_surface_live');

  const isLiveImerg = imergData?.source === 'nasa_gpm_imerg_live';
  const liveRain7d =
    isLiveImerg && imergData?.imerg?.rainFall7dMm !== null ? imergData.imerg.rainFall7dMm : null;

  const displayNdvi = liveNdvi !== null ? liveNdvi.toFixed(2) : landData.ndvi.toFixed(2);
  const displayNdviStatus =
    liveNdvi !== null && modisData
      ? isBn
        ? modisData.modis.ndviStatusBn
        : modisData.modis.ndviStatusEn
      : isBn
      ? landData.ndviStatusBn
      : landData.ndviStatusEn;

  const displayLst = liveLst !== null ? liveLst.toFixed(1) : String(landData.temp);
  const displayLstStatus =
    liveLst !== null
      ? liveLst < 15
        ? isBn
          ? 'শীতল অবস্থা'
          : 'Cool Surface'
        : liveLst <= 30
        ? isBn
          ? 'আদর্শ তাপমাত্রা'
          : 'Optimal Thermal'
        : liveLst <= 35
        ? isBn
          ? 'উষ্ণ অনুকূল'
          : 'Warm Surface'
        : isBn
        ? 'অতিরিক্ত গরম'
        : 'High Surface Heat'
      : isBn
      ? landData.tempStatusBn
      : landData.tempStatusEn;

  const displayRain7d = liveRain7d !== null ? liveRain7d.toFixed(1) : String(landData.rainFall7d);

  // Dynamically calculate 7-day forecast in Dhaka timezone using real live forecast when available
  const dhakaNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
  const currentDayIdx = dhakaNow.getUTCDay(); // 0 = Sun .. 6 = Sat
  const daysShortEn = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const daysShortBn = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

  const forecastDays =
    liveWeather?.forecast7d && liveWeather.forecast7d.length > 0
      ? liveWeather.forecast7d.slice(0, 7).map((item, i) => ({
          day: i === 0 ? (isBn ? 'আজ' : 'TODAY') : isBn ? daysShortBn[item.dayOfWeekIdx] : daysShortEn[item.dayOfWeekIdx],
          temp: isBn ? `+${toBnDigits(item.temp)}°সে` : `+${item.temp}°C`,
          subTemp:
            item.tempMin !== item.tempMax
              ? isBn
                ? `${toBnDigits(item.tempMin)}°/${toBnDigits(item.tempMax)}°`
                : `${item.tempMin}°/${item.tempMax}°`
              : null,
          iconSrc: item.iconSrc,
          alt: item.conditionEn,
          isToday: i === 0,
        }))
      : Array.from({ length: 7 }, (_, i) => {
          const dayIdx = (currentDayIdx + i) % 7;
          const dayLabel = i === 0 ? (isBn ? 'আজ' : 'TODAY') : isBn ? daysShortBn[dayIdx] : daysShortEn[dayIdx];
          return {
            day: dayLabel,
            temp: isBn ? `+${toBnDigits(weather.temp)}°সে` : `+${weather.temp}°C`,
            subTemp: null as string | null,
            iconSrc: weather.iconSrc,
            alt: weather.conditionEn,
            isToday: i === 0,
          };
        });

  const weatherBadgeLabel =
    liveWeather?.source === 'met_norway_live'
      ? isBn
        ? 'লাইভ আবহাওয়া • MET'
        : 'LIVE • MET ECMWF'
      : liveWeather?.source === 'open_meteo_live'
      ? isBn
        ? 'লাইভ আবহাওয়া • OPEN-METEO'
        : 'LIVE • OPEN-METEO'
      : liveWeather?.source === 'nasa_power_live'
      ? isBn
        ? 'লাইভ • নাসা পাওয়ার'
        : 'LIVE • NASA POWER'
      : isBn
      ? 'আঞ্চলিক মানদণ্ড'
      : 'REGIONAL BASELINE';

  const activeCoord = DISTRICT_COORDINATES[currentDistrict.toLowerCase().trim()] || {
    lat: 23.8103,
    lon: 90.4125,
  };
  const weatherTheme = resolveWeatherVisualTheme({
    conditionEn: weather.conditionEn,
    iconSrc: weather.iconSrc,
    rainChance: weather.rainChance,
    cloudCover: liveWeather?.current?.cloudCover,
    temp: weather.temp,
  });

  if (showPlantingAdvisory) {
    return (
      <PlantingWindowAdvisory
        language={language}
        onBack={() => setShowPlantingAdvisory(false)}
        defaultDistrict={currentDistrict}
        onOpenChatWithTopic={onOpenChatWithTopic}
      />
    );
  }

  return (
    <div className="space-y-5 w-full overflow-x-hidden">
      {/* Redesigned Orbital Glass Earth-Observation Console Header */}
      <div className="rounded-3xl glass-dark-orbital text-white p-4 sm:p-6 relative overflow-hidden">
        {/* Real Satellite Earth Backdrop + Orbital Reticle */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <img
            src="/images/satellite_earth.jpg"
            alt="NASA Satellite Earth Imagery"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-40 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#061322]/78 via-[#07182B]/65 to-[#0A2034]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#061322]/80 via-transparent to-cyan-500/10" />

          {/* Orbital Sweep SVG Ring on right */}
          <svg
            viewBox="0 0 220 220"
            className="hidden sm:block absolute -right-10 -top-10 w-60 h-60 opacity-35 animate-orbital-sweep"
            aria-hidden="true"
          >
            <circle cx="110" cy="110" r="96" fill="none" stroke="#38BDF8" strokeWidth="1" strokeDasharray="6 8" />
            <circle cx="110" cy="110" r="68" fill="none" stroke="#22D3EE" strokeWidth="0.8" strokeDasharray="3 6" />
            <circle cx="110" cy="14" r="4" fill="#38BDF8" />
          </svg>
        </div>

        <div className="relative z-10 space-y-4">
          {/* Top Console Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                id="nasa-back-btn"
                type="button"
                onClick={onBack}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/18 backdrop-blur-md text-white transition-colors flex-shrink-0 cursor-pointer border border-white/20"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="hidden sm:flex w-11 h-11 rounded-2xl bg-cyan-400/15 backdrop-blur-md shadow-lg items-center justify-center flex-shrink-0 border border-cyan-300/35">
                <Satellite className="w-6 h-6 text-cyan-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-[11px] font-mono-tabular uppercase tracking-wide sm:tracking-widest text-cyan-300 font-semibold leading-snug">
                  NASA POWER · MODIS MOD13Q1 · GPM IMERG
                </p>
                <h1 className="text-[17px] sm:text-2xl font-black text-white leading-snug sm:leading-tight mt-0.5">
                  {isBn ? 'স্যাটেলাইট ক্লাইমেট ও আর্থ অবজারভেশন' : 'Satellite Earth Observation Console'}
                </h1>
              </div>
            </div>

            {/* Coordinates + Quick District Selector */}
            <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto justify-between sm:justify-end">
              <span className="text-[11px] font-mono-tabular text-cyan-200 bg-black/30 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-cyan-400/30">
                {activeCoord.lat.toFixed(2)}°N · {activeCoord.lon.toFixed(2)}°E
              </span>
              <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20 max-w-[190px]">
                <MapPin className="w-3.5 h-3.5 text-cyan-300 flex-shrink-0" />
                <select
                  id="nasa-header-district-select"
                  value={currentDistrict}
                  onChange={(e) => handleManualDistrictSelect(e.target.value)}
                  className="bg-transparent text-white font-bold text-xs sm:text-sm border-none outline-none cursor-pointer focus:ring-0 pr-1 py-0 truncate"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d} className="bg-slate-900 text-white">
                      {isBn ? getDistrictNameBn(d) : d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Orbital Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-black/28 backdrop-blur-xl border border-white/15 rounded-2xl p-3">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-cyan-200/75 font-semibold block">
                {isBn ? 'NDVI (সবুজতা)' : 'MODIS NDVI'}
              </span>
              <span className="text-base sm:text-lg font-black font-mono-tabular text-emerald-300 mt-0.5 block">
                {isBn ? toBnDigits(displayNdvi) : displayNdvi}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-cyan-200/75 font-semibold block">
                {isBn ? 'ভূপৃষ্ঠ তাপমাত্রা' : 'Surface Temp'}
              </span>
              <span className="text-base sm:text-lg font-black font-mono-tabular text-amber-300 mt-0.5 block">
                {isBn ? `${toBnDigits(displayLst)}°C` : `${displayLst}°C`}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-cyan-200/75 font-semibold block">
                {isBn ? 'মাটির আর্দ্রতা' : 'Soil Wetness'}
              </span>
              <span className="text-base sm:text-lg font-black font-mono-tabular text-sky-300 mt-0.5 block">
                {isBn ? `${toBnDigits(displaySoilMoisture)}%` : `${displaySoilMoisture}%`}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-cyan-200/75 font-semibold block">
                {isBn ? '৭ দিনের বৃষ্টিপাত' : 'IMERG 7d Rain'}
              </span>
              <span className="text-base sm:text-lg font-black font-mono-tabular text-cyan-200 mt-0.5 block">
                {isBn ? `${toBnDigits(displayRain7d)} মিমি` : `${displayRain7d} mm`}
              </span>
            </div>
          </div>

          {/* Segmented Navigation Bar: 4-col on desktop, 2x2 on mobile */}
          <div id="tour-nasa-tabs" className="bg-black/28 backdrop-blur-xl p-1.5 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-1.5 border border-white/15">
            <button
              type="button"
              onClick={() => setActiveTab('risk')}
              className={`py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all text-center flex items-center justify-center whitespace-nowrap cursor-pointer ${
                activeTab === 'risk'
                  ? 'bg-cyan-400 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {isBn ? 'ঝুঁকি ও ফসল' : 'Risk & Crops'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('land')}
              className={`py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all text-center flex items-center justify-center whitespace-nowrap cursor-pointer ${
                activeTab === 'land'
                  ? 'bg-cyan-400 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {isBn ? 'জমির অবস্থা' : 'Land Condition'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('weather')}
              className={`py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all text-center flex items-center justify-center whitespace-nowrap cursor-pointer ${
                activeTab === 'weather'
                  ? 'bg-cyan-400 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {isBn ? 'আবহাওয়া' : 'Weather'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('soil')}
              className={`py-2.5 px-3 text-xs sm:text-sm font-bold rounded-xl transition-all text-center flex items-center justify-center whitespace-nowrap cursor-pointer ${
                activeTab === 'soil'
                  ? 'bg-cyan-400 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {isBn ? 'মাটি ও আর্দ্রতা' : 'Soil & Moisture'}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Two-Column Split: Interactive 64-District Geo-Map + Live Satellite Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div id="tour-nasa-map" className="lg:col-span-5 lg:sticky lg:top-[76px]">
          <BangladeshDistrictMap
            language={language}
            selectedDistrict={currentDistrict}
            onSelectDistrict={handleManualDistrictSelect}
            variant="dark"
            liveTemp={weather.temp}
            liveCondition={isBn ? weather.conditionBn : weather.conditionEn}
            liveSoilMoisture={displaySoilMoisture}
          />
        </div>

        {/* Right Column: Main Satellite Content Area */}
        <div className="lg:col-span-7 space-y-4">
        {/* Tab 0: Agriculture Risk & Crop Suitability Predictor */}
        {activeTab === 'risk' && (
          <div className="space-y-3">
            <RiskPredictorCard
              language={language}
              userDistrict={currentDistrict}
              onNavigateToCropGuide={onNavigateToCropGuide}
              onOpenChatWithTopic={onOpenChatWithTopic}
            />
          </div>
        )}

        {/* Tab 1: Land Condition (Dynamic per District) */}
        {activeTab === 'land' && (
          <div className="space-y-4">
            <MyFieldAerialCard
              language={language}
              district={currentDistrict}
              weather={weather}
              liveNdvi={liveNdvi}
              liveSoilMoisture={powerSurface?.modis?.soilWetnessPct ?? modisData?.modis?.soilWetnessPct ?? null}
              liveLst={liveLst}
              skipLiveFetch
              onSelectCrop={onNavigateToCropGuide}
            />

            {/* Satellite Map Preview Card */}
            <div className="relative rounded-3xl overflow-hidden bg-slate-900 h-48 border border-white/60 dark:border-white/15 shadow-sm">
              <img
                src="/images/aerial_field.jpg"
                alt="Satellite Field NDVI"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
              {/* Location Pill with Interactive Selector */}
              <div className="absolute top-2.5 right-2.5 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-xl text-white text-xs font-medium flex items-center space-x-1.5 border border-white/25 shadow-lg max-w-[175px] sm:max-w-none">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <select
                  id="nasa-land-district-selector"
                  value={currentDistrict}
                  onChange={(e) => handleManualDistrictSelect(e.target.value)}
                  className="bg-transparent text-white font-bold text-xs border-none outline-none cursor-pointer focus:ring-0 pr-1 py-0.5 truncate w-full"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d} className="bg-slate-900 text-white">
                      {isBn ? getDistrictNameBn(d) : `${d}, Bangladesh`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dynamic NDVI banner */}
              <div className="absolute bottom-2.5 left-2.5 bg-black/42 backdrop-blur-md text-white px-3.5 py-1.5 rounded-xl text-xs font-bold border border-emerald-400/45 flex items-center space-x-2 shadow-md">
                {isModisLoading && <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin flex-shrink-0" />}
                <span className="font-mono-tabular">
                  NDVI {isBn ? toBnDigits(displayNdvi) : displayNdvi} · {displayNdviStatus}
                  {liveNdvi !== null && modisData?.modis?.ndviDate ? ' · MOD13Q1' : ''}
                </span>
              </div>
            </div>

            {/* 4 Metric Cards - Live MODIS Terra NDVI/LST + District Telemetry */}
            <div className="grid grid-cols-2 gap-3">
              {/* NDVI (MOD13Q1 250m) */}
              <div className="glass-panel p-3.5 rounded-2xl flex items-center space-x-3 transition-all hover:shadow-md">
                <div className="w-10 h-10 rounded-xl bg-emerald-50/80 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-400/30 flex items-center justify-center flex-shrink-0">
                  {isModisLoading && liveNdvi === null ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Leaf className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase block truncate">
                    NDVI
                  </span>
                  <span className="text-base font-black text-slate-900 dark:text-white font-mono-tabular">
                    {isBn ? toBnDigits(displayNdvi) : displayNdvi}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 block truncate">
                    {displayNdviStatus}
                  </span>
                  {liveNdvi !== null && modisData?.modis?.ndviDate && (
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate font-mono-tabular">
                      {isBn
                        ? `তারিখ: ${toBnDigits(modisData.modis.ndviDate)}`
                        : `Obs: ${modisData.modis.ndviDate}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Soil Moisture (NASA POWER GWETTOP) */}
              <div className="glass-panel p-3.5 rounded-2xl flex items-center space-x-3 transition-all hover:shadow-md">
                <div className="w-10 h-10 rounded-xl bg-blue-50/80 dark:bg-sky-500/15 text-blue-600 dark:text-sky-300 border border-blue-200/80 dark:border-sky-400/30 flex items-center justify-center flex-shrink-0">
                  {isTempLoading && liveSoilWetness === null ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Droplets className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase block truncate">
                    {isBn ? 'মাটির আর্দ্রতা' : 'Soil Moisture'}
                  </span>
                  <span className="text-base font-black text-slate-900 dark:text-white font-mono-tabular">
                    {isBn ? `${toBnDigits(displaySoilMoisture)}%` : `${displaySoilMoisture}%`}
                  </span>
                  <span className={`text-[10px] font-bold block truncate ${displaySoilMoisture < 30 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {displaySoilMoistureStatus}
                  </span>
                  {liveSoilWetness !== null && liveSoilDate && (
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate font-mono-tabular">
                      {isBn
                        ? `NASA POWER • ${toBnDigits(liveSoilDate)}`
                        : `NASA POWER • ${liveSoilDate}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Land Surface Temperature (MOD11A2 1km / NASA POWER TS) */}
              <div className="glass-panel p-3.5 rounded-2xl flex items-center space-x-3 transition-all hover:shadow-md">
                <div className="w-10 h-10 rounded-xl bg-orange-50/80 dark:bg-orange-500/15 text-orange-600 dark:text-orange-300 border border-orange-200/80 dark:border-orange-400/30 flex items-center justify-center flex-shrink-0">
                  {isTempLoading && liveLst === null ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Thermometer className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase block truncate">
                    {liveLst !== null
                      ? isBn
                        ? 'ভূপৃষ্ঠের তাপমাত্রা'
                        : 'Surface Temp'
                      : isBn
                      ? 'তাপমাত্রা'
                      : 'Temperature'}
                  </span>
                  <span className="text-base font-black text-slate-900 dark:text-white font-mono-tabular">
                    {isBn ? `${toBnDigits(displayLst)} °সে` : `${displayLst} °C`}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 block truncate">
                    {displayLstStatus}
                  </span>
                  {liveLst !== null && liveLstDate && (
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate font-mono-tabular">
                      {liveLstSource === 'nasa_power_ts'
                        ? isBn
                          ? `NASA POWER • ${toBnDigits(liveLstDate)}`
                          : `NASA POWER • ${liveLstDate}`
                        : isBn
                        ? `MOD11A2 • ${toBnDigits(liveLstDate)}`
                        : `MOD11A2 • ${liveLstDate}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Rainfall (NASA GPM IMERG V07 7-day) */}
              <div className="glass-panel p-3.5 rounded-2xl flex items-center space-x-3 transition-all hover:shadow-md">
                <div className="w-10 h-10 rounded-xl bg-cyan-50/80 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-400/30 flex items-center justify-center flex-shrink-0">
                  {isImergLoading && liveRain7d === null ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CloudRain className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase block truncate">
                    {isBn ? 'বৃষ্টিপাত' : 'Rain Fall'}{liveRain7d !== null ? ' • IMERG' : ''}
                  </span>
                  <span className="text-base font-black text-slate-900 dark:text-white font-mono-tabular">
                    {isBn ? `${toBnDigits(displayRain7d)} মিমি` : `${displayRain7d} mm`}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono-tabular">
                    {liveRain7d !== null && imergData?.imerg?.latestDate
                      ? isBn
                        ? `গত ৭ দিন (${toBnDigits(imergData.imerg.latestDate)})`
                        : `7d • GPM IMERG (${imergData.imerg.latestDate})`
                      : `(${isBn ? 'গত ৭ দিন' : 'last 7 days'})`}
                  </span>
                </div>
              </div>
            </div>

            {/* Regional AEZ & Live MODIS + GPM IMERG + NASA POWER Satellite Banner */}
            <div className="glass-panel rounded-2xl p-3 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2 min-w-0">
                <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-emerald-900 dark:text-emerald-200 block truncate">
                    {isBn ? landData.aezNameBn : landData.aezNameEn}
                  </span>
                  {(isLiveModis || isLivePower || isLiveImerg) && (
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300/90 block truncate">
                      {[
                        isLiveModis && liveNdvi !== null ? 'MODIS (MOD13Q1)' : null,
                        liveLstSource === 'modis_mod11a2'
                          ? 'MOD11A2 LST'
                          : isLivePower
                          ? 'NASA POWER (TS & Soil)'
                          : null,
                        isLiveImerg ? 'GPM IMERG V07' : null,
                      ]
                        .filter(Boolean)
                        .join(' + ')}
                      {isLiveModis && modisData?.modis?.tile ? ` • Tile ${modisData.modis.tile}` : ''}
                    </span>
                  )}
                </div>
              </div>
              <span className="text-[10px] font-bold bg-white/80 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-400/30 px-2.5 py-0.5 rounded-full shadow-2xs flex-shrink-0">
                {isLiveModis || isLivePower || isLiveImerg ? 'LIVE NASA SATELLITE' : 'NASA MODIS & BARC'}
              </span>
            </div>

            {/* Farmer-Friendly Measurement Scale Guide (পরিমাপ সূচক) */}
            {(() => {
              const ndviNum = liveNdvi !== null ? liveNdvi : landData.ndvi;
              const smNum = displaySoilMoisture;
              const lstNum = liveLst !== null ? liveLst : landData.temp;
              const rainNum = liveRain7d !== null ? liveRain7d : landData.rainFall7d;

              const clampPct = (v: number) => Math.min(97, Math.max(3, Math.round(v)));

              const scales = [
                {
                  id: 'ndvi',
                  label: isBn ? 'NDVI (সবুজতা)' : 'NDVI (Greenness)',
                  valueText: isBn ? toBnDigits(ndviNum.toFixed(2)) : ndviNum.toFixed(2),
                  markerPct: clampPct(ndviNum * 100),
                  segments: [
                    { width: '25%', cls: 'bg-rose-400/85' },
                    { width: '20%', cls: 'bg-amber-400/85' },
                    { width: '15%', cls: 'bg-lime-400/85' },
                    { width: '40%', cls: 'bg-emerald-500' },
                  ],
                  legend: isBn
                    ? '০–০.২৪ ফসলহীন · ০.২৫–০.৪৪ হালকা · ০.৪৫–০.৫৯ মাঝারি · ০.৬০+ ভালো'
                    : '0–0.24 Bare · 0.25–0.44 Sparse · 0.45–0.59 Moderate · 0.60+ Good',
                },
                {
                  id: 'moisture',
                  label: isBn ? 'মাটির আর্দ্রতা (%)' : 'Soil Moisture (%)',
                  valueText: isBn ? `${toBnDigits(Math.round(smNum))}%` : `${Math.round(smNum)}%`,
                  markerPct: clampPct(smNum),
                  segments: [
                    { width: '35%', cls: 'bg-rose-400/85' },
                    { width: '15%', cls: 'bg-amber-400/85' },
                    { width: '35%', cls: 'bg-emerald-500' },
                    { width: '15%', cls: 'bg-sky-500' },
                  ],
                  legend: isBn
                    ? '<৩৫% শুষ্ক · ৩৫–৪৯% কম · ৫০–৮৫% পর্যাপ্ত · >৮৫% অতিরিক্ত'
                    : '<35% Dry · 35–49% Low · 50–85% Optimal · >85% Very Wet',
                },
                {
                  id: 'lst',
                  label: isBn ? 'ভূপৃষ্ঠের তাপমাত্রা (°C)' : 'Surface Temp (°C)',
                  valueText: isBn ? `${toBnDigits(lstNum.toFixed(1))}°C` : `${lstNum.toFixed(1)}°C`,
                  markerPct: clampPct(((lstNum - 5) / 40) * 100),
                  segments: [
                    { width: '25%', cls: 'bg-sky-400/90' },
                    { width: '37.5%', cls: 'bg-emerald-500' },
                    { width: '12.5%', cls: 'bg-amber-400/90' },
                    { width: '25%', cls: 'bg-rose-500' },
                  ],
                  legend: isBn
                    ? '<১৫° শীতল · ১৫–৩০° আদর্শ · ৩১–৩৫° উষ্ণ · >৩৫° অতিরিক্ত গরম'
                    : '<15° Cool · 15–30° Optimal · 31–35° Warm · >35° Heat Stress',
                },
                {
                  id: 'rain',
                  label: isBn ? 'বৃষ্টিপাত (৭ দিন)' : 'Rainfall (7 days)',
                  valueText: isBn ? `${toBnDigits(rainNum.toFixed(1))} মিমি` : `${rainNum.toFixed(1)} mm`,
                  markerPct: clampPct((rainNum / 80) * 100),
                  segments: [
                    { width: '12.5%', cls: 'bg-amber-400/85' },
                    { width: '50%', cls: 'bg-emerald-500' },
                    { width: '37.5%', cls: 'bg-cyan-500' },
                  ],
                  legend: isBn
                    ? '<১০ মিমি কম · ১০–৫০ মিমি স্বাভাবিক · >৫০ মিমি ভারী'
                    : '<10 mm Low · 10–50 mm Normal · >50 mm Heavy',
                },
              ];

              return (
                <div className="glass-panel rounded-2xl p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isBn ? 'পরিমাপ সূচক (কোন মানের মানে কী)' : 'Measurement Scale Guide'}
                    </h3>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {isBn ? 'বিন্দুটি বর্তমান মান' : 'Dot = current value'}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {scales.map((s) => (
                      <div key={s.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {s.label}
                          </span>
                          <span className="font-bold font-mono-tabular text-slate-900 dark:text-white">
                            {s.valueText}
                          </span>
                        </div>
                        <div className="relative h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200/70 dark:bg-white/10">
                          {s.segments.map((seg, idx) => (
                            <div
                              key={idx}
                              style={{ width: seg.width }}
                              className={`h-full ${seg.cls}`}
                            />
                          ))}
                          <span
                            style={{ left: `${s.markerPct}%` }}
                            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-950 border-2 border-slate-900 dark:border-white shadow-sm"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {s.legend}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Tab 2: Weather & Forecast (Dynamic Live-Weather Atmosphere) */}
        {activeTab === 'weather' && (
          <div className="space-y-4">
            {/* Weather Card with Dynamic Live Weather & Crop-Field Atmosphere */}
            <div className={`rounded-3xl p-5 sm:p-6 text-white relative overflow-hidden transition-all duration-500 ${weatherTheme.cardBgClass}`}>
              <img
                src={weatherTheme.sceneImage}
                alt={isBn ? weatherTheme.sceneAltBn : weatherTheme.sceneAltEn}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-55 pointer-events-none"
              />
              <div
                className={`absolute inset-0 pointer-events-none ${weatherTheme.scrimClass}`}
                aria-hidden="true"
              />
              {/* Dynamic Atmospheric Orbs & Weather Phenomena */}
              <div
                className={`absolute -top-14 -right-12 w-52 h-52 rounded-full blur-3xl pointer-events-none ${
                  weatherTheme.accentGlowClass
                } ${weatherTheme.mode === 'sunny' ? 'animate-sun-glow' : ''}`}
              />
              <div
                className={`absolute -bottom-14 -left-10 w-48 h-48 rounded-full blur-3xl pointer-events-none ${weatherTheme.secondaryGlowClass}`}
              />

              {(weatherTheme.mode === 'rainy' || weatherTheme.mode === 'storm') && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-45" aria-hidden="true">
                  {[12, 28, 46, 64, 82].map((leftPct, idx) => (
                    <span
                      key={leftPct}
                      style={{ left: `${leftPct}%`, animationDelay: `${idx * 0.25}s` }}
                      className="animate-rain-drop absolute top-0 w-[1.5px] h-8 bg-gradient-to-b from-transparent via-sky-200 to-white/80 rounded-full"
                    />
                  ))}
                </div>
              )}

              {/* Content on top of Glass */}
              <div className="relative z-10">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-black/30 backdrop-blur-md border border-white/25 text-xs text-white font-semibold shadow-xs max-w-full">
                        <MapPin className="w-3.5 h-3.5 text-[#D8E9A8] flex-shrink-0" />
                        <select
                          id="nasa-weather-district-select"
                          value={currentDistrict}
                          onChange={(e) => handleManualDistrictSelect(e.target.value)}
                          className="bg-transparent text-white font-bold text-xs border-none outline-none cursor-pointer focus:ring-0 pr-1 py-0 truncate"
                        >
                          {BANGLADESH_DISTRICTS.map((d) => (
                            <option key={d} value={d} className="bg-slate-900 text-white">
                              {isBn ? getDistrictNameBn(d) : `${d}, Bangladesh`}
                            </option>
                          ))}
                        </select>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border ${weatherTheme.badgeClass}`}>
                        {isBn ? weatherTheme.atmosphereLabelBn : weatherTheme.atmosphereLabelEn}
                      </span>
                    </div>
                    {isGpsWeather && gpsLocation && (
                      <p className="text-[11px] text-emerald-200 font-semibold mt-1.5 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{isBn ? gpsLocation.placeNameBn : gpsLocation.placeNameEn}</span>
                      </p>
                    )}
                    <h3 className="text-4xl sm:text-5xl font-black font-mono-tabular mt-2.5 tracking-tight drop-shadow-md text-white flex items-center space-x-2">
                      <span>
                        {isWeatherLoading && !isWeatherLive
                          ? isBn
                            ? '-- °সে'
                            : '-- °C'
                          : isBn
                          ? `${toBnDigits(weather.temp)}°C`
                          : `${weather.temp}°C`}
                      </span>
                      {isWeatherLoading && !isWeatherLive && (
                        <Loader2 className="w-5 h-5 text-emerald-300 animate-spin" />
                      )}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/90 font-semibold mt-0.5 flex items-center space-x-1.5">
                      <span className="truncate">{liveDate.dayOfWeek} · {isBn ? weather.conditionBn : weather.conditionEn}</span>
                    </p>
                  </div>

                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/28 backdrop-blur-md flex items-center justify-center border border-white/25 p-2 shadow-lg">
                    <img
                      src={weather.iconSrc}
                      alt={weather.conditionEn}
                      className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/icons/weather/sunny.svg';
                      }}
                    />
                  </div>
                </div>

                {/* Atmospheric Sub-stats */}
                <div className={`grid grid-cols-3 gap-2 mt-4 pt-3.5 pb-2.5 px-3 rounded-2xl text-center text-xs shadow-inner ${weatherTheme.subPanelClass}`}>
                  <div>
                    <span className="text-[10px] text-white/75 block font-medium">
                      {isBn ? 'বাতাসের আর্দ্রতা' : 'Humidity'}
                    </span>
                    <span className="font-extrabold font-mono-tabular text-white text-sm sm:text-base">
                      {isBn ? `${toBnDigits(weather.humidity)}%` : `${weather.humidity}%`}
                    </span>
                  </div>
                  <div className="border-x border-white/15">
                    <span className="text-[10px] text-white/75 block font-medium">
                      {isBn ? 'বাতাসের বেগ' : 'Wind Speed'}
                    </span>
                    <span className="font-extrabold font-mono-tabular text-white text-sm sm:text-base">
                      {isBn ? `${toBnDigits(weather.windSpeed)} কিমি/ঘ` : `${weather.windSpeed} km/h`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/75 block font-medium">
                      {isBn ? 'বৃষ্টিপাতের ঝুঁকি' : 'Rain Chance'}
                    </span>
                    <span className={`font-extrabold font-mono-tabular text-sm sm:text-base ${weatherTheme.metricAccentClass}`}>
                      {isBn ? `${toBnDigits(weather.rainChance)}%` : `${weather.rainChance}%`}
                    </span>
                  </div>
                </div>

                {/* 7-Day Forecast Strip */}
                <div className="mt-4 pt-3 border-t border-white/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] sm:text-[11px] font-bold text-white/85 uppercase tracking-wider block">
                      {isBn ? '৭ দিনের পূর্বাভাস' : '7-Day Forecast'}
                    </span>
                    <span className="text-[10px] text-white/85 font-semibold font-mono-tabular">
                      {weatherBadgeLabel}
                    </span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-7 sm:overflow-visible sm:pb-0 text-center">
                    {forecastDays.map((item, i) => (
                      <div
                        key={i}
                        className={`${
                          item.isToday
                            ? 'bg-emerald-500/25 backdrop-blur-md border-emerald-300/60 shadow-md ring-1.5 ring-amber-300/70'
                            : 'bg-black/28 hover:bg-black/38 backdrop-blur-md border-white/22 shadow-xs'
                        } min-w-[66px] sm:min-w-0 flex-shrink-0 rounded-xl p-1.5 sm:p-2 flex flex-col items-center transition-all duration-150 border hover:-translate-y-0.5`}
                      >
                        <span className={`text-[9px] sm:text-[10px] font-extrabold ${item.isToday ? 'text-amber-200' : 'text-green-100'}`}>
                          {item.day}
                        </span>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full my-1 bg-white/15 backdrop-blur-sm shadow-xs border border-white/25 flex items-center justify-center flex-shrink-0 p-1">
                          <img
                            src={item.iconSrc}
                            alt={item.alt}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/icons/weather/sunny.svg';
                            }}
                          />
                        </div>
                        <span className="text-[9px] sm:text-[10px] font-black text-white leading-none drop-shadow-xs">
                          {item.temp}
                        </span>
                        {item.subTemp && (
                          <span className="text-[8px] text-green-100/80 leading-none mt-0.5">
                            {item.subTemp}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Farming Guidance for Current Weather */}
            <div className="glass-panel rounded-2xl p-4 text-slate-900 dark:text-slate-100">
              <h4 className="text-xs font-bold text-[#1E5128] dark:text-emerald-300 uppercase tracking-wider mb-3">
                {isBn ? `${currentDistrict} অঞ্চলের জন্য চাষের গুরুত্বপূর্ণ তথ্য` : `Farming Guidance for ${currentDistrict}`}
              </h4>

              <div className="space-y-3">
                <div className="flex items-center space-x-3 pb-2 border-b border-emerald-200/70 dark:border-emerald-400/20">
                  <div className="w-9 h-9 rounded-xl bg-blue-100/80 dark:bg-sky-500/15 p-1 flex items-center justify-center flex-shrink-0 shadow-2xs border border-blue-200/80 dark:border-sky-400/30">
                    <img
                      src="/icons/weather/rain.svg"
                      alt="Rain"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1">
                    <span className="text-xs sm:text-sm font-bold block text-slate-900 dark:text-white">
                      {weather.rainChance > 40
                        ? (isBn ? 'বৃষ্টিপাতের উচ্চ সম্ভাবনা' : 'High Chance of Rain')
                        : (isBn ? 'স্বল্প বৃষ্টির সম্ভাবনা' : 'Low Chance of Rain')}
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-300 block">
                      {weather.rainChance > 40
                        ? (isBn ? 'জমির নিচু অংশে নিষ্কাশন নিশ্চিত করুন। সার প্রয়োগ স্থগিত রাখুন।' : 'Ensure field drainage. Postpone fertilizer broadcasting.')
                        : (isBn ? 'হালকা আর্দ্রতা রয়েছে, প্রয়োজনীয় সেচের পরিকল্পনা নিন।' : 'Soil moisture stable, plan irrigation as scheduled.')}
                      {liveRain7d !== null && (
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          {isBn
                            ? ` (GPM IMERG ৭ দিন: ${toBnDigits(displayRain7d)} মিমি)`
                            : ` (GPM IMERG 7d: ${displayRain7d} mm)`}
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 pb-2 border-b border-emerald-200/70 dark:border-emerald-400/20">
                  <div className="w-8 h-8 rounded-lg bg-cyan-100/80 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-400/30 flex items-center justify-center flex-shrink-0">
                    <Droplets className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <span className="text-xs sm:text-sm font-bold block text-slate-900 dark:text-white">
                      {isBn ? `মাটির আর্দ্রতা: ${toBnDigits(displaySoilMoisture)}%` : `Soil Moisture: ${displaySoilMoisture}%`}
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-300">
                      {displaySoilMoisture < 30
                        ? (isBn ? 'মাটির আর্দ্রতা কম, দ্রুত সেচ প্রদান জরুরি।' : 'Soil moisture is low, timely irrigation recommended.')
                        : (isBn ? 'মাটিতে উপযুক্ত আর্দ্রতা বিরাজমান।' : 'Optimal soil wetness, no excess water needed.')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100/80 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-400/30 flex items-center justify-center flex-shrink-0">
                    <Thermometer className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <span className="text-xs sm:text-sm font-bold block text-slate-900 dark:text-white">
                      {isBn
                        ? `তাপমাত্রা: ${toBnDigits(weather.temp)} °সে (${weather.conditionBn})`
                        : `Temperature: ${weather.temp} °C (${weather.conditionEn})`}
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-300">
                      {weather.temp >= 34
                        ? isBn
                          ? 'উচ্চ তাপমাত্রা — সকাল বা বিকেলে সেচ দিন এবং দুপুরে স্প্রে এড়িয়ে চলুন।'
                          : 'High heat — irrigate in early morning or late afternoon and avoid midday spraying.'
                        : weather.temp <= 18
                        ? isBn
                          ? 'শীতল আবহাওয়া — বীজতলায় পলিথিন ব্যবহার করুন এবং কুয়াশা থেকে চারা রক্ষা করুন।'
                          : 'Cool weather — protect seedbeds from cold dew and morning fog.'
                        : isBn
                        ? 'ফসলের বৃদ্ধি ও পরাগায়নের জন্য অনুকূল পরিবেশ।'
                        : 'Favorable thermal conditions for active growth and grain filling.'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Soil & Moisture (BARC AEZ + FRG Fertilizer Calculator) */}
        {activeTab === 'soil' && (() => {
          const barcSoil = getBarcSoilFertility(landData.aezNameEn);
          const barcDose = getBarcFertilizerRecommendation(landData.aezNameEn, barcCrop);
          const doseValues = barcUnit === 'bigha' ? barcDose.perBighaKg : barcDose.perHectareKg;
          const unitLabel = barcUnit === 'bigha' ? (isBn ? 'কেজি/বিঘা' : 'kg/bigha') : (isBn ? 'কেজি/হেক্টর' : 'kg/ha');

          return (
            <div className="space-y-4">
              {/* BARC AEZ Soil Fertility Profile */}
              <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-white/60 dark:bg-white/10 flex-shrink-0 border border-slate-200/70 dark:border-white/15">
                    <img
                      src="/images/soil_sample.jpg"
                      alt="Soil Profile"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                        {isBn ? `${getDistrictNameBn(currentDistrict)} মাটির স্বাস্থ্য প্রোফাইল` : `${currentDistrict} Soil Health Profile`}
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50/80 dark:bg-sky-500/15 text-blue-800 dark:text-sky-200 border border-blue-200/80 dark:border-sky-400/30 flex-shrink-0 mt-0.5">
                        {isBn ? `BARC ${barcSoil.aezCode}` : `BARC ${barcSoil.aezCode}`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-medium">
                      {isBn ? landData.soilTextureBn : landData.soilTextureEn}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50/80 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-400/30">
                        {isBn ? `pH ${toBnDigits(landData.soilPh)} (${landData.soilPhStatusBn})` : `pH ${landData.soilPh} (${landData.soilPhStatusEn})`}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                        {isBn ? landData.aezNameBn : landData.aezNameEn}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary NPK + Micronutrients & Organic Matter (BARC Standard) */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">Nitrogen (N)</span>
                    <span className="font-bold text-xs text-amber-700 dark:text-amber-300">{isBn ? landData.nitrogenBn : landData.nitrogenEn}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">Phosphorus (P)</span>
                    <span className="font-bold text-xs text-emerald-700 dark:text-emerald-300">{isBn ? landData.phosphorusBn : landData.phosphorusEn}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">Potassium (K)</span>
                    <span className="font-bold text-xs text-emerald-700 dark:text-emerald-300">{isBn ? landData.potassiumBn : landData.potassiumEn}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">{isBn ? 'জৈব পদার্থ (OM)' : 'Organic Matter'}</span>
                    <span className="font-bold text-[11px] text-slate-800 dark:text-slate-100">{isBn ? barcSoil.organicMatterBn : barcSoil.organicMatterEn}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">{isBn ? 'সালফার (S)' : 'Sulfur (S)'}</span>
                    <span className="font-bold text-xs text-amber-700 dark:text-amber-300">{isBn ? barcSoil.sulfurBn : barcSoil.sulfurEn}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">{isBn ? 'দস্তা (Zn)' : 'Zinc (Zn)'}</span>
                    <span className="font-bold text-[11px] text-amber-700 dark:text-amber-300">{isBn ? barcSoil.zincBn : barcSoil.zincEn}</span>
                  </div>
                </div>

                {/* BARC AEZ Soil Management Tip */}
                <div className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-500/12 backdrop-blur-md border border-amber-200/80 dark:border-amber-400/30 text-[11px] text-amber-950 dark:text-amber-200 font-medium">
                  <strong className="font-bold">{isBn ? 'BARC মাটি সংশোধন পরামর্শ: ' : 'BARC Soil Amendment: '}</strong>
                  {isBn ? barcDose.soilAmendmentBn : barcDose.soilAmendmentEn}
                </div>
              </div>

              {/* BARC Fertilizer Recommendation Guide (FRG) Interactive Dosage Card */}
              <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-emerald-200/70 dark:border-emerald-400/25 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h4 className="font-black text-xs sm:text-sm text-[#1E5128] dark:text-emerald-300 uppercase tracking-wider">
                      {isBn ? 'BARC সার সুপারিশ নির্দেশিকা (FRG)' : 'BARC Fertilizer Guide (FRG)'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isBn
                        ? `${barcSoil.aezCode} উর্বরতা অনুযায়ী ফসলভিত্তিক সুষম সারের হিসাব`
                        : `Balanced nutrient prescription calibrated for ${barcSoil.aezCode}`}
                    </p>
                  </div>

                  {/* Unit Toggle: Bigha (33 decimals) vs Hectare */}
                  <div className="flex items-center glass-panel-subtle p-0.5 rounded-lg text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setBarcUnit('bigha')}
                      className={`px-2 py-1 rounded-md cursor-pointer transition-all ${
                        barcUnit === 'bigha' ? 'glass-hero-emerald text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isBn ? 'বিঘা (৩৩ শতক)' : 'Per Bigha'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBarcUnit('ha')}
                      className={`px-2 py-1 rounded-md cursor-pointer transition-all ${
                        barcUnit === 'ha' ? 'glass-hero-emerald text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isBn ? 'হেক্টর' : 'Per Hectare'}
                    </button>
                  </div>
                </div>

                {/* Crop selector */}
                <div>
                  <label htmlFor="barc-crop-selector" className="sr-only">Select Crop</label>
                  <select
                    id="barc-crop-selector"
                    value={barcCrop}
                    onChange={(e) => setBarcCrop(e.target.value as BarcCropId)}
                    className="w-full glass-input rounded-xl px-3 py-2 text-xs font-bold text-emerald-950 dark:text-emerald-100 cursor-pointer"
                  >
                    {BARC_CROPS.map((c) => (
                      <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                        {isBn ? c.nameBn : c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Calculated BARC Doses Grid */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-emerald-50/75 dark:bg-emerald-500/12 border border-emerald-200/80 dark:border-emerald-400/25">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block">{isBn ? 'ইউরিয়া' : 'Urea'}</span>
                    <span className="text-sm font-black text-emerald-900 dark:text-emerald-300 font-mono-tabular">
                      {isBn ? toBnDigits(doseValues.urea) : doseValues.urea}
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{unitLabel}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50/75 dark:bg-emerald-500/12 border border-emerald-200/80 dark:border-emerald-400/25">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block">{isBn ? 'টিএসপি (TSP)' : 'TSP'}</span>
                    <span className="text-sm font-black text-emerald-900 dark:text-emerald-300 font-mono-tabular">
                      {isBn ? toBnDigits(doseValues.tsp) : doseValues.tsp}
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{unitLabel}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50/75 dark:bg-emerald-500/12 border border-emerald-200/80 dark:border-emerald-400/25">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block">{isBn ? 'এমওপি (পটাশ)' : 'MoP'}</span>
                    <span className="text-sm font-black text-emerald-900 dark:text-emerald-300 font-mono-tabular">
                      {isBn ? toBnDigits(doseValues.mop) : doseValues.mop}
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{unitLabel}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block">{isBn ? 'জিপসাম' : 'Gypsum'}</span>
                    <span className="text-sm font-black text-slate-900 dark:text-white font-mono-tabular">
                      {isBn ? toBnDigits(doseValues.gypsum) : doseValues.gypsum}
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{unitLabel}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block">{isBn ? 'দস্তা (জিংক)' : 'Zinc Sulfate'}</span>
                    <span className="text-sm font-black text-slate-900 dark:text-white font-mono-tabular">
                      {isBn ? toBnDigits(doseValues.zinc) : doseValues.zinc}
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{unitLabel}</span>
                  </div>
                  <div className="p-2.5 rounded-xl glass-panel-subtle">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block">{isBn ? 'বোরন' : 'Boron'}</span>
                    <span className="text-sm font-black text-slate-900 dark:text-white font-mono-tabular">
                      {doseValues.boron > 0
                        ? isBn
                          ? toBnDigits(doseValues.boron)
                          : doseValues.boron
                        : isBn
                        ? 'প্রয়োজন নেই'
                        : 'Optional'}
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">
                      {doseValues.boron > 0 ? unitLabel : isBn ? 'ধানের জন্য' : 'N/A rice'}
                    </span>
                  </div>
                </div>

                {/* Split Application Rule */}
                <p className="text-[11px] text-slate-700 dark:text-slate-300 glass-panel-subtle p-2.5 rounded-xl leading-relaxed">
                  <strong className="text-slate-900 dark:text-white">{isBn ? 'প্রয়োগ পদ্ধতি: ' : 'Split Schedule: '}</strong>
                  {isBn ? barcDose.applicationNoteBn : barcDose.applicationNoteEn}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    const selectedBarcCrop = BARC_CROPS.find((c) => c.id === barcCrop);
                    const cropLabel = isBn
                      ? selectedBarcCrop?.nameBn || barcCrop
                      : selectedBarcCrop?.nameEn || barcCrop;
                    onOpenChatWithTopic?.(
                      isBn
                        ? `${getDistrictNameBn(currentDistrict)} (${landData.aezNameBn}, মাটির pH ${toBnDigits(landData.soilPh)}) অঞ্চলে ${cropLabel} চাষে BARC সার প্রয়োগের কিস্তি ও নিয়ম বিস্তারিত বুঝিয়ে বলুন: ইউরিয়া ${toBnDigits(doseValues.urea)} ${unitLabel}, টিএসপি ${toBnDigits(doseValues.tsp)} ${unitLabel}, এমওপি ${toBnDigits(doseValues.mop)} ${unitLabel}।`
                        : `Explain BARC Fertilizer Recommendation Guide (FRG) split schedule for ${cropLabel} in ${currentDistrict} (${landData.aezNameEn}, soil pH ${landData.soilPh}): Urea ${doseValues.urea} ${unitLabel}, TSP ${doseValues.tsp} ${unitLabel}, MoP ${doseValues.mop} ${unitLabel}.`
                    );
                  }}
                  className="w-full py-2.5 glass-hero-emerald hover:brightness-110 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <span>{isBn ? `${getDistrictNameBn(currentDistrict)} মাটির জন্য বিস্তারিত এআই পরামর্শ নিন` : `Ask AI Agronomist About ${currentDistrict} Soil`}</span>
                </button>
              </div>
            </div>
          );
        })()}
        </div>
      </div>
    </div>
  );
};
