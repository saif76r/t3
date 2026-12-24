import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Droplets,
  Sprout,
  Layers,
  Thermometer,
  Satellite,
  Wind,
  FlaskConical,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Activity,
} from 'lucide-react';
import { Language } from '../types';
import { getDistrictLandData, DistrictWeatherInfo } from '../data/weatherData';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import droneFieldImg from '../assets/images/drone_patchwork_field_1796655884187.jpg';
import { toBnDigits } from '../utils/agronomicEngine';
import { fetchModisDirectFromNasa, fetchPowerSurfaceDirect } from '../utils/nasaDirectClient';

type MetricStatus = 'good' | 'warn' | 'urgent';

interface StatusMeta {
  labelBn: string;
  labelEn: string;
  textClass: string;
  barClass: string;
  badgeClass: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const STATUS_META: Record<MetricStatus, StatusMeta> = {
  good: {
    labelBn: 'ভালো',
    labelEn: 'Good',
    textClass: 'text-[#1F6F50] dark:text-[#D9E8A0]',
    barClass: 'bg-[#1F6F50] dark:bg-[#D9E8A0]',
    badgeClass: 'bg-[#1F6F50]/10 text-[#1F6F50] dark:bg-[#D9E8A0]/15 dark:text-[#D9E8A0]',
    Icon: CheckCircle2,
  },
  warn: {
    labelBn: 'সতর্ক',
    labelEn: 'Caution',
    textClass: 'text-[#D97706] dark:text-[#F59E0B]',
    barClass: 'bg-[#D97706] dark:bg-[#F59E0B]',
    badgeClass: 'bg-[#D97706]/12 text-[#B45309] dark:bg-[#F59E0B]/16 dark:text-[#FCD34D]',
    Icon: AlertTriangle,
  },
  urgent: {
    labelBn: 'জরুরি',
    labelEn: 'Urgent',
    textClass: 'text-[#DC2626] dark:text-[#F87171]',
    barClass: 'bg-[#DC2626] dark:bg-[#F87171]',
    badgeClass: 'bg-[#DC2626]/12 text-[#B91C1C] dark:bg-[#F87171]/16 dark:text-[#FCA5A5]',
    Icon: AlertCircle,
  },
};

interface MyFieldAerialCardProps {
  language: Language;
  district: string;
  weather: DistrictWeatherInfo;
  liveNdvi?: number | null;
  liveSoilMoisture?: number | null;
  liveLst?: number | null;
  skipLiveFetch?: boolean;
  onSelectCrop?: (cropId: string) => void;
  onOpenSatelliteMap?: () => void;
  onBack?: () => void;
}

const MODIS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const POWER_CACHE_TTL_MS = 3 * 60 * 60 * 1000;

function readCachedNdvi(district: string): number | null {
  try {
    const raw = localStorage.getItem(`krishi_modis_live_v1_${district.toLowerCase().trim()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const val = parsed?.payload?.modis?.ndvi;
    if (parsed?.expiresAt > Date.now() && typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function readCachedSoilWetness(district: string): number | null {
  try {
    const raw = localStorage.getItem(`krishi_power_surface_v1_${district.toLowerCase().trim()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const val = parsed?.payload?.modis?.soilWetnessPct;
    if (parsed?.expiresAt > Date.now() && typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function readCachedLst(district: string): number | null {
  const suffix = district.toLowerCase().trim();
  for (const key of [`krishi_modis_live_v1_${suffix}`, `krishi_power_surface_v1_${suffix}`]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const val = parsed?.payload?.modis?.lstCelsius;
      if (parsed?.expiresAt > Date.now() && typeof val === 'number' && Number.isFinite(val)) {
        return val;
      }
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

export const MyFieldAerialCard: React.FC<MyFieldAerialCardProps> = ({
  language,
  district,
  weather,
  liveNdvi,
  liveSoilMoisture,
  liveLst,
  skipLiveFetch = false,
  onOpenSatelliteMap,
  onBack,
}) => {
  const isBn = language === 'bn';

  const landData = useMemo(() => getDistrictLandData(district), [district]);

  const [fetchedNdvi, setFetchedNdvi] = useState<number | null>(() => readCachedNdvi(district));
  const [fetchedSoilMoisture, setFetchedSoilMoisture] = useState<number | null>(() =>
    readCachedSoilWetness(district)
  );
  const [fetchedLst, setFetchedLst] = useState<number | null>(() => readCachedLst(district));

  useEffect(() => {
    const cachedNdvi = readCachedNdvi(district);
    const cachedWetness = readCachedSoilWetness(district);
    const cachedLst = readCachedLst(district);
    setFetchedNdvi(cachedNdvi);
    setFetchedSoilMoisture(cachedWetness);
    setFetchedLst(cachedLst);

    if (skipLiveFetch) return;

    const controller = new AbortController();
    let active = true;
    const keySuffix = district.toLowerCase().trim();

    if (cachedWetness === null || cachedLst === null) {
      fetchPowerSurfaceDirect(district, controller.signal)
        .then((res) => {
          if (!active || !res?.modis) return;
          const pct = res.modis.soilWetnessPct;
          const lst = res.modis.lstCelsius;
          if (typeof pct === 'number' && Number.isFinite(pct)) {
            setFetchedSoilMoisture(pct);
          }
          if (typeof lst === 'number' && Number.isFinite(lst)) {
            setFetchedLst((prev) => prev ?? lst);
          }
          if ((typeof pct === 'number' && Number.isFinite(pct)) || (typeof lst === 'number' && Number.isFinite(lst))) {
            try {
              localStorage.setItem(
                `krishi_power_surface_v1_${keySuffix}`,
                JSON.stringify({ expiresAt: Date.now() + POWER_CACHE_TTL_MS, payload: res })
              );
            } catch {
              // ignore storage quota
            }
          }
        })
        .catch(() => {
          // keep regional baseline
        });
    }

    if (cachedNdvi === null) {
      const modisController = new AbortController();
      const onParentAbort = () => modisController.abort();
      controller.signal.addEventListener('abort', onParentAbort, { once: true });
      const hardCap = setTimeout(() => modisController.abort(), 5200);

      (async () => {
        try {
          let resolved: any = null;
          const startedAt = Date.now();
          try {
            const res = await fetch(
              `/api/nasa/modis?district=${encodeURIComponent(district)}`,
              { signal: modisController.signal }
            );
            if (res.ok) {
              const json = await res.json();
              if (json?.source === 'nasa_ornl_modis_live' || json?.source === 'nasa_power_surface_live') {
                resolved = json;
              }
            }
          } catch {
            // fallback below if backend failed quickly
          }

          if (
            (!resolved || typeof resolved?.modis?.ndvi !== 'number') &&
            Date.now() - startedAt < 2500 &&
            active &&
            !modisController.signal.aborted
          ) {
            const direct = await fetchModisDirectFromNasa(district, modisController.signal);
            if (direct) resolved = direct;
          }

          if (!active || !resolved?.modis) return;

          if (typeof resolved.modis.ndvi === 'number' && Number.isFinite(resolved.modis.ndvi)) {
            setFetchedNdvi(resolved.modis.ndvi);
            if (resolved.source === 'nasa_ornl_modis_live') {
              try {
                localStorage.setItem(
                  `krishi_modis_live_v1_${keySuffix}`,
                  JSON.stringify({ expiresAt: Date.now() + MODIS_CACHE_TTL_MS, payload: resolved })
                );
              } catch {
                // ignore storage quota
              }
            }
          }
          if (
            typeof resolved.modis.soilWetnessPct === 'number' &&
            Number.isFinite(resolved.modis.soilWetnessPct)
          ) {
            setFetchedSoilMoisture((prev) => prev ?? resolved.modis.soilWetnessPct);
          }
          if (
            typeof resolved.modis.lstCelsius === 'number' &&
            Number.isFinite(resolved.modis.lstCelsius)
          ) {
            setFetchedLst(resolved.modis.lstCelsius);
          }
        } catch {
          // keep regional baseline
        } finally {
          clearTimeout(hardCap);
          controller.signal.removeEventListener('abort', onParentAbort);
        }
      })();
    }

    return () => {
      active = false;
      controller.abort();
    };
  }, [district, skipLiveFetch]);

  const effectiveNdvi =
    typeof liveNdvi === 'number' && Number.isFinite(liveNdvi)
      ? liveNdvi
      : typeof fetchedNdvi === 'number' && Number.isFinite(fetchedNdvi)
      ? fetchedNdvi
      : landData.ndvi;

  const effectiveSoilMoisture =
    typeof liveSoilMoisture === 'number' && Number.isFinite(liveSoilMoisture)
      ? liveSoilMoisture
      : typeof fetchedSoilMoisture === 'number' && Number.isFinite(fetchedSoilMoisture)
      ? fetchedSoilMoisture
      : landData.soilMoisture;

  const effectiveLst =
    typeof liveLst === 'number' && Number.isFinite(liveLst)
      ? liveLst
      : typeof fetchedLst === 'number' && Number.isFinite(fetchedLst)
      ? fetchedLst
      : Number.isFinite(weather.temp)
      ? weather.temp
      : landData.temp;

  // Derive realistic field metrics from live NASA MODIS NDVI / POWER soil wetness, BARC NPK & live weather
  const soilMoisturePct = Math.min(95, Math.max(20, Math.round(effectiveSoilMoisture)));
  const plantHealthPct = Math.min(98, Math.max(55, Math.round(effectiveNdvi * 100)));

  const npkInfo = useMemo(() => {
    const scoreOf = (lvl: string) => {
      const s = (lvl || '').toLowerCase();
      if (s === 'high') return 3;
      if (s === 'medium') return 2;
      return 1;
    };
    const total =
      scoreOf(landData.nitrogenEn) +
      scoreOf(landData.phosphorusEn) +
      scoreOf(landData.potassiumEn);
    const pct = Math.round((total / 9) * 100);
    const status: MetricStatus = total >= 7 ? 'good' : total >= 5 ? 'warn' : 'urgent';
    const labelBn = total >= 7 ? 'উন্নত' : total >= 5 ? 'মাঝারি' : 'কম';
    const labelEn = total >= 7 ? 'Good' : total >= 5 ? 'Moderate' : 'Low';
    const breakdownBn = `নাইট্রোজেন: ${landData.nitrogenBn} · ফসফরাস: ${landData.phosphorusBn} · পটাশিয়াম: ${landData.potassiumBn}`;
    const breakdownEn = `Nitrogen: ${landData.nitrogenEn} · Phosphorus: ${landData.phosphorusEn} · Potassium: ${landData.potassiumEn}`;
    return { pct, status, labelBn, labelEn, breakdownBn, breakdownEn };
  }, [landData]);

  const surfaceTempInfo = useMemo(() => {
    const val = Math.round(effectiveLst * 10) / 10;
    const barPct = Math.min(100, Math.max(10, Math.round(((val - 10) / 35) * 100)));
    if (val < 15) {
      return {
        val,
        barPct,
        status: 'warn' as MetricStatus,
        hintBn: 'শীতল — বীজ অঙ্কুরোদগম ধীর',
        hintEn: 'Cool — slow germination',
      };
    }
    if (val <= 30) {
      return {
        val,
        barPct,
        status: 'good' as MetricStatus,
        hintBn: 'আদর্শ ভূপৃষ্ঠ তাপমাত্রা (NASA)',
        hintEn: 'Optimal surface warmth (NASA)',
      };
    }
    if (val <= 35) {
      return {
        val,
        barPct,
        status: 'warn' as MetricStatus,
        hintBn: 'উষ্ণ — বিকেলে সেচ দিন',
        hintEn: 'Warm — irrigate late afternoon',
      };
    }
    return {
      val,
      barPct,
      status: 'urgent' as MetricStatus,
      hintBn: 'অতিরিক্ত গরম — মালচিং করুন',
      hintEn: 'Heat stress — apply mulch',
    };
  }, [effectiveLst]);

  const waterStatus: MetricStatus =
    soilMoisturePct >= 50 && soilMoisturePct <= 85 ? 'good' : soilMoisturePct < 35 ? 'urgent' : 'warn';
  const healthStatus: MetricStatus =
    plantHealthPct >= 72 ? 'good' : plantHealthPct >= 60 ? 'warn' : 'urgent';

  const telemetryTiles: {
    id: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    hint?: string;
    barPct: number;
    status: MetricStatus;
  }[] = [
    {
      id: 'water',
      icon: Droplets,
      label: isBn ? 'মাটির আর্দ্রতা' : 'Soil Moisture',
      value: `${isBn ? toBnDigits(soilMoisturePct) : soilMoisturePct}%`,
      hint: isBn ? 'উপরিভাগের আর্দ্রতা (NASA)' : 'Topsoil wetness (NASA)',
      barPct: soilMoisturePct,
      status: waterStatus,
    },
    {
      id: 'health',
      icon: Sprout,
      label: isBn ? 'গাছের স্বাস্থ্য' : 'Plant Health',
      value: `${isBn ? toBnDigits(plantHealthPct) : plantHealthPct}%`,
      hint: isBn ? 'MODIS NDVI ভিত্তিক' : 'Based on MODIS NDVI',
      barPct: plantHealthPct,
      status: healthStatus,
    },
    {
      id: 'soil',
      icon: Layers,
      label: isBn ? 'মাটির পুষ্টি উপাদান' : 'Soil Nutrients',
      value: isBn ? npkInfo.labelBn : npkInfo.labelEn,
      hint: isBn ? npkInfo.breakdownBn : npkInfo.breakdownEn,
      barPct: npkInfo.pct,
      status: npkInfo.status,
    },
    {
      id: 'lst',
      icon: Thermometer,
      label: isBn ? 'ভূপৃষ্ঠের তাপমাত্রা' : 'Surface Temp (LST)',
      value: `${isBn ? toBnDigits(surfaceTempInfo.val.toFixed(1)) : surfaceTempInfo.val.toFixed(1)}°C`,
      hint: isBn ? surfaceTempInfo.hintBn : surfaceTempInfo.hintEn,
      barPct: surfaceTempInfo.barPct,
      status: surfaceTempInfo.status,
    },
  ];

  return (
    <section
      id="my-field-aerial-card"
      className="kg-card overflow-hidden h-full flex flex-col justify-between"
    >
      {/* Compact Header Image with Dark Readability Scrim */}
      <div className="relative h-40 w-full overflow-hidden">
        <img
          src={droneFieldImg}
          alt={isBn ? 'আমার ফসলের মাঠের আকাশ দৃশ্য' : 'Aerial view of crop field plots'}
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#14231C]/88 via-[#14231C]/52 to-[#14231C]/48 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 h-full p-4 flex flex-col justify-between text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label={isBn ? 'ফিরে যান' : 'Go back'}
                  className="w-10 h-10 rounded-full media-scrim-glass flex items-center justify-center shrink-0 cursor-pointer hover:bg-black/60 transition-colors duration-200"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[1.75] text-white" />
                </button>
              )}
              <div className="min-w-0">
                <h2 className="text-[20px] font-bold tracking-tight text-white leading-tight truncate">
                  {isBn ? 'আমার ফসলের মাঠ' : 'My Crop Field'}
                </h2>
                <p className="text-[14px] text-white/85 font-normal truncate">
                  {isBn ? getDistrictNameBn(district) : district} ·{' '}
                  {isBn ? landData.soilTextureBn : landData.soilTextureEn}
                </p>
              </div>
            </div>

            {onOpenSatelliteMap && (
              <button
                type="button"
                onClick={onOpenSatelliteMap}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-full media-scrim-glass hover:bg-black/65 text-[14px] font-semibold text-white transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Satellite className="w-5 h-5 stroke-[1.75] text-[#D9E8A0]" />
                <span>{isBn ? 'ম্যাপ' : 'Map'}</span>
              </button>
            )}
          </div>

          {/* Non-duplicated compact telemetry strip (Soil pH | Wind | NDVI) */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/20 text-[14px]">
            <div className="flex items-center gap-2 min-w-0">
              <FlaskConical className="w-5 h-5 stroke-[1.75] text-[#D9E8A0] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[12px] text-white/75 leading-none truncate">
                  {isBn ? 'মাটির গড় pH' : 'Avg Soil pH'}
                </span>
                <span className="block font-semibold font-mono-tabular text-white leading-tight mt-0.5">
                  {isBn ? toBnDigits(landData.soilPh.toFixed(1)) : landData.soilPh.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 min-w-0 border-l border-white/20 pl-2">
              <Wind className="w-5 h-5 stroke-[1.75] text-[#D9E8A0] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[12px] text-white/75 leading-none truncate">
                  {isBn ? 'বাতাস' : 'Wind'}
                </span>
                <span className="block font-semibold font-mono-tabular text-white leading-tight mt-0.5 truncate">
                  {isBn ? `${toBnDigits(weather.windSpeed)} কিমি` : `${weather.windSpeed} km/h`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 min-w-0 border-l border-white/20 pl-2">
              <Activity className="w-5 h-5 stroke-[1.75] text-[#D9E8A0] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[12px] text-white/75 leading-none truncate">
                  {isBn ? 'NDVI সূচক' : 'NDVI'}
                </span>
                <span className="block font-semibold font-mono-tabular text-white leading-tight mt-0.5">
                  {isBn ? toBnDigits(effectiveNdvi.toFixed(2)) : effectiveNdvi.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2x2 Flat Field Metric Grid with Explicit Status Labels + Progress Bars */}
      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="grid grid-cols-2 gap-4">
          {telemetryTiles.map((tile) => {
            const Icon = tile.icon;
            const meta = STATUS_META[tile.status];
            const StatusIcon = meta.Icon;
            return (
              <div
                key={tile.id}
                className="rounded-[12px] bg-[var(--kg-surface-subtle)] border border-[var(--kg-border)] p-4 flex flex-col justify-between gap-2 transition-colors duration-200"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className={`w-5 h-5 stroke-[1.75] shrink-0 ${meta.textClass}`} />
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold leading-none whitespace-nowrap ${meta.badgeClass}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5 stroke-[2] shrink-0" />
                    <span>{isBn ? meta.labelBn : meta.labelEn}</span>
                  </span>
                </div>

                <div>
                  <p className="text-[24px] font-bold font-mono-tabular text-[var(--kg-text)] leading-tight">
                    {tile.value}
                  </p>
                  <p className="text-[14px] font-normal text-[var(--kg-text-muted)] truncate">
                    {tile.label}
                  </p>
                  {tile.hint && (
                    <p className="text-[12px] text-[var(--kg-text-muted)]/85 mt-0.5 leading-snug break-words">
                      {tile.hint}
                    </p>
                  )}
                </div>

                <div className="w-full h-1.5 rounded-full bg-black/8 dark:bg-white/12 overflow-hidden">
                  <div
                    style={{ width: `${tile.barPct}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[14px] text-[var(--kg-text-muted)] truncate">
          {isBn ? landData.aezNameBn : landData.aezNameEn}
        </p>
      </div>
    </section>
  );
};
