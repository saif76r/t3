import React, { useMemo } from 'react';
import {
  ChevronLeft,
  Droplets,
  Sprout,
  Layers,
  Bug,
  MapPin,
  Satellite,
  Wind,
  CloudRain,
  FlaskConical,
} from 'lucide-react';
import { Language } from '../types';
import { getDistrictLandData, DistrictWeatherInfo } from '../data/weatherData';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import droneFieldImg from '../assets/images/drone_patchwork_field_1796655884187.jpg';

const toBnDigits = (val: number | string) =>
  String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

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

  const telemetryTiles = [
    {
      id: 'water',
      icon: Droplets,
      label: isBn ? 'পানির স্তর' : 'Water Depth',
      value: `${isBn ? toBnDigits(waterDepthPct) : waterDepthPct}%`,
      accentClass: 'text-sky-300',
    },
    {
      id: 'health',
      icon: Sprout,
      label: isBn ? 'গাছের স্বাস্থ্য' : 'Plant Health',
      value: `${isBn ? toBnDigits(plantHealthPct) : plantHealthPct}%`,
      accentClass: 'text-[#BFE84C]',
    },
    {
      id: 'soil',
      icon: Layers,
      label: isBn ? 'মাটির উর্বরতা' : 'Soil',
      value: `${isBn ? toBnDigits(soilFertilityPct) : soilFertilityPct}%`,
      accentClass: 'text-emerald-300',
    },
    {
      id: 'pest',
      icon: Bug,
      label: isBn ? 'পোকার ঝুঁকি' : 'Pest',
      value: `${isBn ? toBnDigits(pestRiskPct) : pestRiskPct}%`,
      accentClass: pestRiskPct >= 15 ? 'text-amber-300' : 'text-emerald-200',
    },
  ];

  return (
    <section
      id="my-field-aerial-card"
      className="relative rounded-[32px] overflow-hidden min-h-[540px] sm:min-h-[580px] flex flex-col justify-between text-white shadow-[0_24px_56px_-18px_rgba(4,24,14,0.65)] border border-white/20"
    >
      {/* Aerial Patchwork Drone Field Photo */}
      <img
        src={droneFieldImg}
        alt={isBn ? 'আমার ফসলের মাঠের আকাশ দৃশ্য' : 'Aerial view of crop field plots'}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-black/60 pointer-events-none"
        aria-hidden="true"
      />

      {/* TOP BAR */}
      <div className="relative z-20 px-4 pt-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={isBn ? 'ফিরে যান' : 'Go back'}
              className="w-10 h-10 rounded-full bg-black/28 hover:bg-black/42 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
          ) : (
            <div className="w-10 h-10 rounded-full bg-black/28 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-[#BFE84C]" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate drop-shadow-sm">
              {isBn ? 'আমার ফসলের মাঠ' : 'My Crop Field'}
            </h2>
            <p className="text-[11px] text-white/85 font-medium truncate drop-shadow-sm">
              {isBn ? `${getDistrictNameBn(district)} · লাইভ মাঠ বিশ্লেষণ` : `${district} · Live Field Telemetry`}
            </p>
          </div>
        </div>

        {onOpenSatelliteMap && (
          <button
            type="button"
            onClick={onOpenSatelliteMap}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/28 hover:bg-black/42 backdrop-blur-md border border-white/25 text-[11px] font-bold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Satellite className="w-3.5 h-3.5 text-[#BFE84C]" />
            <span>{isBn ? '৬৪ জেলা ম্যাপ' : 'Satellite Map'}</span>
          </button>
        )}
      </div>

      {/* CLEAN LIVE FIELD SUMMARY BAR (NO CLUTTERED CROP PINS) */}
      <div className="relative z-20 flex-1 flex flex-col justify-between px-4 py-4">
        <div className="mx-auto w-full max-w-[360px] rounded-2xl bg-black/40 backdrop-blur-xl border border-white/22 px-4 py-3 shadow-2xl">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] text-white/75 font-medium">
                <FlaskConical className="w-3 h-3 text-emerald-300 shrink-0" />
                <span className="truncate">{isBn ? 'মাটির pH' : 'Soil pH'}</span>
              </div>
              <p className="font-bold font-mono-tabular text-sm text-white mt-0.5 truncate">
                {isBn ? toBnDigits(landData.soilPh.toFixed(1)) : landData.soilPh.toFixed(1)}
              </p>
            </div>

            <div className="min-w-0 border-l border-white/20 pl-2.5">
              <div className="flex items-center gap-1 text-[10px] text-white/75 font-medium">
                <CloudRain className="w-3 h-3 text-sky-300 shrink-0" />
                <span className="truncate">{isBn ? 'বৃষ্টি সম্ভাবনা' : 'Rain Risk'}</span>
              </div>
              <p className="font-bold font-mono-tabular text-sm text-[#BFE84C] mt-0.5 truncate">
                {isBn ? `${toBnDigits(weather.rainChance)}%` : `${weather.rainChance}%`}
              </p>
            </div>

            <div className="min-w-0 border-l border-white/20 pl-2.5">
              <div className="flex items-center gap-1 text-[10px] text-white/75 font-medium">
                <Wind className="w-3 h-3 text-teal-200 shrink-0" />
                <span className="truncate">{isBn ? 'বাতাস' : 'Wind'}</span>
              </div>
              <p className="font-bold font-mono-tabular text-sm text-white mt-0.5 truncate">
                {isBn ? `${toBnDigits(weather.windSpeed)} কিমি/ঘ` : `${weather.windSpeed} km/h`}
              </p>
            </div>
          </div>
        </div>

        {/* Subtle Soil & AEZ Badge Above Telemetry Card */}
        <div className="mt-auto self-start max-w-full rounded-2xl bg-black/38 backdrop-blur-md border border-white/20 px-3.5 py-2 shadow-lg">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#BFE84C]">
            {isBn ? landData.aezNameBn : landData.aezNameEn}
          </p>
          <p className="text-xs font-bold text-white/95 truncate mt-0.5">
            {isBn ? landData.soilTextureBn : landData.soilTextureEn}
          </p>
        </div>
      </div>

      {/* BOTTOM 2x2 FROSTED GLASS TELEMETRY CARD */}
      <div className="relative z-20 p-3.5 sm:p-4 pt-0">
        <div className="rounded-[26px] bg-black/28 backdrop-blur-xl border border-white/22 p-2.5 grid grid-cols-2 gap-2.5 shadow-2xl">
          {telemetryTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <div
                key={tile.id}
                className="rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/18 px-3.5 py-3 flex flex-col justify-between gap-2 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                    <Icon className={`w-4 h-4 ${tile.accentClass}`} />
                  </span>
                  <span className="text-xs font-medium text-white/85 truncate">
                    {tile.label}
                  </span>
                </div>
                <span className="text-2xl font-bold font-mono-tabular text-white leading-none">
                  {tile.value}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
