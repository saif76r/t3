import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  Droplets,
  Sprout,
  Layers,
  Bug,
  MapPin,
  Satellite,
  ArrowUpRight,
} from 'lucide-react';
import { Language } from '../types';
import { getDistrictLandData } from '../data/weatherData';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import { DistrictWeatherInfo } from '../data/weatherData';
import droneFieldImg from '../assets/images/drone_patchwork_field_1796655884187.jpg';

const toBnDigits = (val: number | string) =>
  String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

export interface FieldPlotMarker {
  id: string;
  cropId: string;
  nameBn: string;
  nameEn: string;
  image: string;
  yieldBn: string;
  yieldEn: string;
  ageBn: string;
  ageEn: string;
  leftPct: number;
  topPct: number;
}

const DEFAULT_PLOT_MARKERS: FieldPlotMarker[] = [
  {
    id: 'plot-rice',
    cropId: 'rice',
    nameBn: 'আমন ধান',
    nameEn: 'Paddy Rice',
    image: '/images/crop_rice.jpg',
    yieldBn: '৫.২ টন',
    yieldEn: '5.2 Tons',
    ageBn: '৫৮ দিন',
    ageEn: '58 Days',
    leftPct: 19,
    topPct: 26,
  },
  {
    id: 'plot-potato',
    cropId: 'potato',
    nameBn: 'গোল আলু',
    nameEn: 'Potato',
    image: '/images/crop_potato.jpg',
    yieldBn: '১২ টন',
    yieldEn: '12 Tons',
    ageBn: '৪৪ দিন',
    ageEn: '44 Days',
    leftPct: 79,
    topPct: 24,
  },
  {
    id: 'plot-onion',
    cropId: 'onion',
    nameBn: 'পেঁয়াজ / রসুন',
    nameEn: 'Onion / Garlic',
    image: '/images/crop_onion.jpg',
    yieldBn: '৩.৮ টন',
    yieldEn: '3.8 Tons',
    ageBn: '৩৬ দিন',
    ageEn: '36 Days',
    leftPct: 27,
    topPct: 48,
  },
  {
    id: 'plot-chili',
    cropId: 'chili',
    nameBn: 'পাকা মরিচ',
    nameEn: 'Ripe Chili',
    image: '/images/crop_chili.jpg',
    yieldBn: '২.৪ টন',
    yieldEn: '2.4 Tons',
    ageBn: '৬২ দিন',
    ageEn: '62 Days',
    leftPct: 81,
    topPct: 40,
  },
  {
    id: 'plot-tomato',
    cropId: 'tomato',
    nameBn: 'টমেটো',
    nameEn: 'Tomato',
    image: '/images/crop_tomato.jpg',
    yieldBn: '৮.৫ টন',
    yieldEn: '8.5 Tons',
    ageBn: '৪৯ দিন',
    ageEn: '49 Days',
    leftPct: 68,
    topPct: 54,
  },
];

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
  onSelectCrop,
  onOpenSatelliteMap,
  onBack,
}) => {
  const isBn = language === 'bn';
  const [selectedPlotId, setSelectedPlotId] = useState<string>('plot-tomato');

  const landData = useMemo(() => getDistrictLandData(district), [district]);

  const activePlot = useMemo(
    () => DEFAULT_PLOT_MARKERS.find((p) => p.id === selectedPlotId) || DEFAULT_PLOT_MARKERS[4],
    [selectedPlotId]
  );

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
        className="absolute inset-0 bg-gradient-to-b from-black/38 via-transparent to-black/52 pointer-events-none"
        aria-hidden="true"
      />

      {/* Isometric Dashed Plot Divider Lines (Matches Right Screen Mockup) */}
      <svg
        viewBox="0 0 400 560"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
        aria-hidden="true"
      >
        <polygon
          points="75,215 215,155 370,225 225,310"
          fill="rgba(255,255,255,0.06)"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="1.6"
          strokeDasharray="6 6"
        />
        <line
          x1="145"
          y1="185"
          x2="295"
          y2="265"
          stroke="rgba(255,255,255,0.62)"
          strokeWidth="1.4"
          strokeDasharray="5 5"
        />
        <line
          x1="285"
          y1="188"
          x2="135"
          y2="268"
          stroke="rgba(255,255,255,0.62)"
          strokeWidth="1.4"
          strokeDasharray="5 5"
        />
        <line
          x1="35"
          y1="295"
          x2="225"
          y2="310"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
          strokeDasharray="5 5"
        />
      </svg>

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
              {isBn ? `${getDistrictNameBn(district)} · প্লট পরিদর্শন` : `${district} · Interactive Plot View`}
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

      {/* INTERACTIVE AERIAL FIELD PINS + FLOATING TOOLTIP */}
      <div className="relative z-20 flex-1 min-h-[270px]">
        {/* Selected Crop Floating Translucent Frosted Tooltip */}
        <div className="mx-auto mt-3 w-fit max-w-[90%] rounded-2xl bg-black/40 backdrop-blur-xl border border-white/22 px-4 py-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-5 text-xs">
            <div>
              <p className="text-[10px] text-white/75 font-medium">
                {isBn ? 'সম্ভাব্য ফলন' : 'Yield'}
              </p>
              <p className="font-bold font-mono-tabular text-white mt-0.5">
                {isBn ? activePlot.yieldBn : activePlot.yieldEn}
              </p>
            </div>
            <div className="border-l border-white/20 pl-4">
              <p className="text-[10px] text-white/75 font-medium">
                {isBn ? 'গাছের বয়স' : 'Plant Age'}
              </p>
              <p className="font-bold font-mono-tabular text-white mt-0.5">
                {isBn ? activePlot.ageBn : activePlot.ageEn}
              </p>
            </div>
            {onSelectCrop && (
              <button
                type="button"
                onClick={() => onSelectCrop(activePlot.cropId)}
                title={isBn ? 'ফসল গাইড দেখুন' : 'Open crop guide'}
                className="w-8 h-8 rounded-full bg-[#8AC926] hover:bg-[#9BE030] text-slate-950 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Clickable Crop Pins Anchored Across the Field */}
        {DEFAULT_PLOT_MARKERS.map((marker) => {
          const isSelected = marker.id === activePlot.id;
          return (
            <button
              key={marker.id}
              type="button"
              onClick={() => setSelectedPlotId(marker.id)}
              style={{ left: `${marker.leftPct}%`, top: `${marker.topPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer focus:outline-none"
            >
              <div
                className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border backdrop-blur-md transition-all duration-200 ${
                  isSelected
                    ? 'bg-[#4E8C2B]/80 border-[#BFE84C] text-white scale-110 shadow-[0_8px_22px_rgba(138,201,38,0.45)]'
                    : 'bg-black/32 border-white/25 text-white hover:bg-black/48 hover:scale-105'
                }`}
              >
                <img
                  src={marker.image}
                  alt={isBn ? marker.nameBn : marker.nameEn}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover border border-white/40 shrink-0"
                />
                <span className="text-[11px] font-bold whitespace-nowrap">
                  {isBn ? marker.nameBn : marker.nameEn}
                </span>
              </div>
              <span className="w-px h-5 border-l border-dashed border-white/75" />
              <span
                className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all ${
                  isSelected ? 'bg-[#8AC926]/45 scale-125' : 'bg-white/25'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isSelected ? 'bg-[#BFE84C]' : 'bg-white'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* BOTTOM 2x2 FROSTED GLASS TELEMETRY CARD */}
      <div className="relative z-20 p-3.5 sm:p-4">
        <div className="rounded-[26px] bg-black/24 backdrop-blur-xl border border-white/22 p-2.5 grid grid-cols-2 gap-2.5 shadow-2xl">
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
