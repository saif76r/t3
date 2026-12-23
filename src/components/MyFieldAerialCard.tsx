import React, { useMemo } from 'react';
import {
  ChevronLeft,
  Droplets,
  Sprout,
  Layers,
  Bug,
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
  onSelectCrop?: (cropId: string) => void;
  onOpenSatelliteMap?: () => void;
  onBack?: () => void;
}

export const MyFieldAerialCard: React.FC<MyFieldAerialCardProps> = ({
  language,
  district,
  weather,
  onOpenSatelliteMap,
  onBack,
}) => {
  const isBn = language === 'bn';

  const landData = useMemo(() => getDistrictLandData(district), [district]);

  // Derive realistic field metrics from live district soil/NDVI/weather telemetry
  const waterDepthPct = Math.min(95, Math.max(25, Math.round(landData.soilMoisture)));
  const plantHealthPct = Math.min(98, Math.max(55, Math.round(landData.ndvi * 100)));
  const soilFertilityPct = useMemo(() => {
    const phDiff = Math.abs(landData.soilPh - 6.5);
    return Math.min(92, Math.max(58, Math.round(82 - phDiff * 10)));
  }, [landData.soilPh]);
  const pestRiskPct = useMemo(() => {
    if (weather.humidity >= 80 && weather.rainChance >= 50) return 24;
    if (weather.humidity >= 75) return 14;
    return 5;
  }, [weather.humidity, weather.rainChance]);

  const waterStatus: MetricStatus =
    waterDepthPct >= 50 && waterDepthPct <= 85 ? 'good' : waterDepthPct < 35 ? 'urgent' : 'warn';
  const healthStatus: MetricStatus =
    plantHealthPct >= 72 ? 'good' : plantHealthPct >= 60 ? 'warn' : 'urgent';
  const soilStatus: MetricStatus =
    soilFertilityPct >= 72 ? 'good' : soilFertilityPct >= 62 ? 'warn' : 'urgent';
  const pestStatus: MetricStatus =
    pestRiskPct <= 10 ? 'good' : pestRiskPct <= 20 ? 'warn' : 'urgent';

  const telemetryTiles: {
    id: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    barPct: number;
    status: MetricStatus;
  }[] = [
    {
      id: 'water',
      icon: Droplets,
      label: isBn ? 'পানির স্তর' : 'Water Depth',
      value: `${isBn ? toBnDigits(waterDepthPct) : waterDepthPct}%`,
      barPct: waterDepthPct,
      status: waterStatus,
    },
    {
      id: 'health',
      icon: Sprout,
      label: isBn ? 'গাছের স্বাস্থ্য' : 'Plant Health',
      value: `${isBn ? toBnDigits(plantHealthPct) : plantHealthPct}%`,
      barPct: plantHealthPct,
      status: healthStatus,
    },
    {
      id: 'soil',
      icon: Layers,
      label: isBn ? 'মাটির উর্বরতা' : 'Soil Fertility',
      value: `${isBn ? toBnDigits(soilFertilityPct) : soilFertilityPct}%`,
      barPct: soilFertilityPct,
      status: soilStatus,
    },
    {
      id: 'pest',
      icon: Bug,
      label: isBn ? 'পোকার ঝুঁকি' : 'Pest Risk',
      value: `${isBn ? toBnDigits(pestRiskPct) : pestRiskPct}%`,
      barPct: Math.min(100, pestRiskPct * 3),
      status: pestStatus,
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
                  {isBn ? 'মাটির pH' : 'Soil pH'}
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
                  {isBn ? toBnDigits(landData.ndvi.toFixed(2)) : landData.ndvi.toFixed(2)}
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
                  <p className="text-[28px] font-bold font-mono-tabular text-[var(--kg-text)] leading-tight">
                    {tile.value}
                  </p>
                  <p className="text-[14px] font-normal text-[var(--kg-text-muted)] truncate">
                    {tile.label}
                  </p>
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
