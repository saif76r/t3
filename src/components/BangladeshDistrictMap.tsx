import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Search,
  Compass,
  Layers,
  Droplets,
  Leaf,
  Navigation,
  X,
  Satellite,
  LocateFixed,
  Globe,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { Language } from '../types';
import { BANGLADESH_DISTRICTS, getDistrictNameBn } from '../data/bangladeshAgriData';
import { DISTRICT_COORDINATES } from '../services/modisService';
import { getDistrictLandData } from '../data/weatherData';

export type DivisionId =
  | 'All'
  | 'Dhaka'
  | 'Chattogram'
  | 'Rajshahi'
  | 'Khulna'
  | 'Sylhet'
  | 'Rangpur'
  | 'Barishal'
  | 'Mymensingh';

type GoogleMapTypeId = 'hybrid' | 'satellite' | 'terrain' | 'roadmap';

const BD_OVERVIEW_CENTER = { lat: 23.685, lng: 90.3563 };
const BD_OVERVIEW_ZOOM = 7;
const DISTRICT_FOCUS_ZOOM = 10;

const DISTRICT_DIVISION: Record<string, Exclude<DivisionId, 'All'>> = {
  // Dhaka Division (13)
  Dhaka: 'Dhaka',
  Faridpur: 'Dhaka',
  Gazipur: 'Dhaka',
  Gopalganj: 'Dhaka',
  Kishoreganj: 'Dhaka',
  Madaripur: 'Dhaka',
  Manikganj: 'Dhaka',
  Munshiganj: 'Dhaka',
  Narayanganj: 'Dhaka',
  Narsingdi: 'Dhaka',
  Rajbari: 'Dhaka',
  Shariatpur: 'Dhaka',
  Tangail: 'Dhaka',
  // Mymensingh Division (4)
  Jamalpur: 'Mymensingh',
  Mymensingh: 'Mymensingh',
  Netrokona: 'Mymensingh',
  Sherpur: 'Mymensingh',
  // Chattogram Division (11)
  Bandarban: 'Chattogram',
  Brahmanbaria: 'Chattogram',
  Chandpur: 'Chattogram',
  Chattogram: 'Chattogram',
  "Cox's Bazar": 'Chattogram',
  Cumilla: 'Chattogram',
  Feni: 'Chattogram',
  Khagrachhari: 'Chattogram',
  Lakshmipur: 'Chattogram',
  Noakhali: 'Chattogram',
  Rangamati: 'Chattogram',
  // Rajshahi Division (8)
  Bogura: 'Rajshahi',
  Chapainawabganj: 'Rajshahi',
  Joypurhat: 'Rajshahi',
  Naogaon: 'Rajshahi',
  Natore: 'Rajshahi',
  Pabna: 'Rajshahi',
  Rajshahi: 'Rajshahi',
  Sirajganj: 'Rajshahi',
  // Rangpur Division (8)
  Dinajpur: 'Rangpur',
  Gaibandha: 'Rangpur',
  Kurigram: 'Rangpur',
  Lalmonirhat: 'Rangpur',
  Nilphamari: 'Rangpur',
  Panchagarh: 'Rangpur',
  Rangpur: 'Rangpur',
  Thakurgaon: 'Rangpur',
  // Khulna Division (10)
  Bagerhat: 'Khulna',
  Chuadanga: 'Khulna',
  Jashore: 'Khulna',
  Jhenaidah: 'Khulna',
  Khulna: 'Khulna',
  Kushtia: 'Khulna',
  Magura: 'Khulna',
  Meherpur: 'Khulna',
  Narail: 'Khulna',
  Satkhira: 'Khulna',
  // Barishal Division (6)
  Barguna: 'Barishal',
  Barishal: 'Barishal',
  Bhola: 'Barishal',
  Jhalokathi: 'Barishal',
  Patuakhali: 'Barishal',
  Pirojpur: 'Barishal',
  // Sylhet Division (4)
  Habiganj: 'Sylhet',
  Moulvibazar: 'Sylhet',
  Sunamganj: 'Sylhet',
  Sylhet: 'Sylhet',
};

const DIVISION_META: Record<
  DivisionId,
  { labelEn: string; labelBn: string; dotColor: string }
> = {
  All: { labelEn: 'All (64)', labelBn: 'সকল (৬৪)', dotColor: '#10B981' },
  Dhaka: { labelEn: 'Dhaka', labelBn: 'ঢাকা', dotColor: '#10B981' },
  Chattogram: { labelEn: 'Chattogram', labelBn: 'চট্টগ্রাম', dotColor: '#38BDF8' },
  Rajshahi: { labelEn: 'Rajshahi', labelBn: 'রাজশাহী', dotColor: '#F59E0B' },
  Rangpur: { labelEn: 'Rangpur', labelBn: 'রংপুর', dotColor: '#84CC16' },
  Khulna: { labelEn: 'Khulna', labelBn: 'খুলনা', dotColor: '#14B8A6' },
  Barishal: { labelEn: 'Barishal', labelBn: 'বরিশাল', dotColor: '#06B6D4' },
  Sylhet: { labelEn: 'Sylhet', labelBn: 'সিলেট', dotColor: '#A855F7' },
  Mymensingh: { labelEn: 'Mymensingh', labelBn: 'ময়মনসিংহ', dotColor: '#EC4899' },
};

const MAP_MODE_OPTIONS: {
  id: GoogleMapTypeId;
  labelBn: string;
  labelEn: string;
}[] = [
  { id: 'hybrid', labelBn: 'লাইভ স্যাটেলাইট', labelEn: 'Hybrid' },
  { id: 'satellite', labelBn: 'শুধু স্যাটেলাইট', labelEn: 'Satellite' },
  { id: 'terrain', labelBn: 'ভূপ্রকৃতি', labelEn: 'Terrain' },
  { id: 'roadmap', labelBn: 'রোড ম্যাপ', labelEn: 'Map' },
];

interface DistrictNode {
  name: string;
  nameBn: string;
  lat: number;
  lon: number;
  division: Exclude<DivisionId, 'All'>;
  color: string;
}

interface MapCameraSyncProps {
  mapIdKey: string;
  lat: number;
  lng: number;
  focusSeq: number;
  resetSeq: number;
}

const MapCameraSync: React.FC<MapCameraSyncProps> = ({
  mapIdKey,
  lat,
  lng,
  focusSeq,
  resetSeq,
}) => {
  const map = useMap(mapIdKey);
  const isFirstDistrictMount = useRef(true);
  const lastResetSeq = useRef(resetSeq);

  useEffect(() => {
    if (!map) return;
    if (isFirstDistrictMount.current) {
      isFirstDistrictMount.current = false;
      return;
    }
    map.panTo({ lat, lng });
    const currentZoom = map.getZoom() ?? BD_OVERVIEW_ZOOM;
    if (currentZoom < DISTRICT_FOCUS_ZOOM) {
      map.setZoom(DISTRICT_FOCUS_ZOOM);
    }
  }, [map, lat, lng, focusSeq]);

  useEffect(() => {
    if (!map) return;
    if (lastResetSeq.current === resetSeq) return;
    lastResetSeq.current = resetSeq;
    map.panTo(BD_OVERVIEW_CENTER);
    map.setZoom(BD_OVERVIEW_ZOOM);
  }, [map, resetSeq]);

  return null;
};

interface DistrictMarkerItemProps {
  node: DistrictNode;
  isSelected: boolean;
  isInfoOpen: boolean;
  isBn: boolean;
  isDark: boolean;
  liveTemp?: number;
  onSelect: (districtName: string) => void;
  onCloseInfo: () => void;
}

const DistrictMarkerItem: React.FC<DistrictMarkerItemProps> = React.memo(
  ({ node, isSelected, isInfoOpen, isBn, isDark, liveTemp, onSelect, onCloseInfo }) => {
    const [markerRef, marker] = useAdvancedMarkerRef();
    const land = useMemo(() => (isInfoOpen ? getDistrictLandData(node.name) : null), [isInfoOpen, node.name]);

    const handleClick = useCallback(() => {
      onSelect(node.name);
    }, [node.name, onSelect]);

    return (
      <>
        <AdvancedMarker
          ref={markerRef}
          position={{ lat: node.lat, lng: node.lon }}
          onClick={handleClick}
          title={`${node.nameBn} (${node.name})`}
          zIndex={isSelected ? 100 : 1}
        >
          <Pin
            background={isSelected ? (isDark ? '#22D3EE' : '#0B5334') : node.color}
            borderColor="#FFFFFF"
            glyphColor={isSelected ? (isDark ? '#082F49' : '#D8E9A8') : '#FFFFFF'}
            scale={isSelected ? 1.32 : 0.86}
          />
        </AdvancedMarker>

        {isSelected && isInfoOpen && marker && land && (
          <InfoWindow
            anchor={marker}
            maxWidth={250}
            onCloseClick={onCloseInfo}
          >
            <div className="p-1 text-slate-900 min-w-[180px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-sm text-[#0B5334]">
                  {isBn ? node.nameBn : node.name}
                </span>
                {typeof liveTemp === 'number' && (
                  <span className="text-xs font-extrabold font-mono bg-emerald-100 text-[#0B5334] px-1.5 py-0.5 rounded">
                    {liveTemp}°C
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                {isBn
                  ? `${DIVISION_META[node.division].labelBn} বিভাগ`
                  : `${node.division} Division`}
              </p>
              <div className="mt-2 pt-1.5 border-t border-slate-200 grid grid-cols-2 gap-1.5 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">
                    {isBn ? 'মাটির pH' : 'Soil pH'}
                  </span>
                  <span className="font-bold text-slate-800">{land.soilPh}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">
                    {isBn ? 'আর্দ্রতা' : 'Moisture'}
                  </span>
                  <span className="font-bold text-slate-800">{land.soilMoisture}%</span>
                </div>
              </div>
              <p className="text-[10px] font-mono text-slate-400 mt-1.5">
                {node.lat.toFixed(4)}°N, {node.lon.toFixed(4)}°E
              </p>
            </div>
          </InfoWindow>
        )}
      </>
    );
  }
);

DistrictMarkerItem.displayName = 'DistrictMarkerItem';

interface BangladeshDistrictMapProps {
  language: Language;
  selectedDistrict: string;
  onSelectDistrict: (district: string) => void;
  variant?: 'light' | 'dark';
  compact?: boolean;
  liveTemp?: number;
  liveCondition?: string;
}

export const BangladeshDistrictMap: React.FC<BangladeshDistrictMapProps> = ({
  language,
  selectedDistrict,
  onSelectDistrict,
  variant = 'light',
  compact = false,
  liveTemp,
  liveCondition,
}) => {
  const isBn = language === 'bn';
  const isDark = variant === 'dark';
  const apiStatus = useApiLoadingStatus();
  const hasMapsApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const mapInstanceId = compact ? 'bd-home-satellite-map' : 'bd-console-satellite-map';

  const [activeDivision, setActiveDivision] = useState<DivisionId>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mapTypeId, setMapTypeId] = useState<GoogleMapTypeId>('hybrid');
  const [infoWindowDistrict, setInfoWindowDistrict] = useState<string | null>(null);
  const [focusSeq, setFocusSeq] = useState<number>(0);
  const [resetSeq, setResetSeq] = useState<number>(0);

  const toBnDigits = (val: number | string) =>
    String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

  const districtNodes: DistrictNode[] = useMemo(() => {
    return BANGLADESH_DISTRICTS.map((name) => {
      const coord = DISTRICT_COORDINATES[name.toLowerCase()] || { lat: 23.8103, lon: 90.4125 };
      const division = DISTRICT_DIVISION[name] || 'Dhaka';
      return {
        name,
        nameBn: getDistrictNameBn(name),
        lat: coord.lat,
        lon: coord.lon,
        division,
        color: DIVISION_META[division].dotColor,
      };
    });
  }, []);

  const normalizedSelected = useMemo(() => {
    const lower = (selectedDistrict || 'Dhaka').toLowerCase().trim();
    const found = BANGLADESH_DISTRICTS.find((d) => d.toLowerCase() === lower);
    return found || 'Dhaka';
  }, [selectedDistrict]);

  const matchingDistricts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return districtNodes.filter((d) => {
      const matchesDivision = activeDivision === 'All' || d.division === activeDivision;
      const matchesSearch =
        !q || d.name.toLowerCase().includes(q) || d.nameBn.toLowerCase().includes(q);
      return matchesDivision && matchesSearch;
    });
  }, [districtNodes, activeDivision, searchQuery]);

  const visibleMarkers = useMemo(() => {
    const list = [...matchingDistricts];
    if (!list.some((d) => d.name === normalizedSelected)) {
      const selectedNode = districtNodes.find((d) => d.name === normalizedSelected);
      if (selectedNode) list.push(selectedNode);
    }
    return list;
  }, [matchingDistricts, districtNodes, normalizedSelected]);

  const activeNode = useMemo(
    () => districtNodes.find((d) => d.name === normalizedSelected) || districtNodes[0],
    [districtNodes, normalizedSelected]
  );

  const landData = useMemo(() => getDistrictLandData(normalizedSelected), [normalizedSelected]);

  const handleDistrictPick = useCallback(
    (districtName: string) => {
      onSelectDistrict(districtName);
      setInfoWindowDistrict(districtName);
      setFocusSeq((s) => s + 1);
    },
    [onSelectDistrict]
  );

  const handleCloseInfo = useCallback(() => {
    setInfoWindowDistrict(null);
  }, []);

  const handleResetOverview = () => {
    setInfoWindowDistrict(null);
    setResetSeq((s) => s + 1);
  };

  const handleFocusActive = () => {
    setInfoWindowDistrict(normalizedSelected);
    setFocusSeq((s) => s + 1);
  };

  const isMapFailed =
    !hasMapsApiKey ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;
  const isMapLoading =
    hasMapsApiKey &&
    (apiStatus === APILoadingStatus.LOADING || apiStatus === APILoadingStatus.NOT_LOADED);

  return (
    <div
      className={`rounded-3xl overflow-hidden transition-all ${
        isDark ? 'glass-dark-orbital text-white' : 'glass-panel text-slate-900'
      }`}
    >
      {/* Header Bar */}
      <div
        className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 ${
          isDark ? 'border-cyan-400/20 bg-slate-950/35 backdrop-blur-md' : 'border-white/55 bg-white/25 backdrop-blur-md'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isDark
                ? 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-300'
                : 'glass-hero-emerald text-[#D8E9A8]'
            }`}
          >
            <Satellite className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h3
              className={`font-black text-sm sm:text-base tracking-tight truncate ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {isBn
                ? '৬৪ জেলার লাইভ স্যাটেলাইট মানচিত্র'
                : '64-District Live Satellite Map'}
            </h3>
            <p
              className={`text-[11px] truncate ${
                isDark ? 'text-cyan-200/80' : 'text-slate-500 font-medium'
              }`}
            >
              {isBn
                ? 'Google Maps লাইভ স্যাটেলাইট ভিউ · যেকোনো জেলায় ক্লিক করে জুম করুন'
                : 'Live Google Satellite imagery · Click any pin or pick district to inspect'}
            </p>
          </div>
        </div>

        <div
          className={`hidden sm:flex items-center gap-1.5 text-[11px] font-mono-tabular px-2.5 py-1 rounded-lg border flex-shrink-0 backdrop-blur-md ${
            isDark
              ? 'bg-cyan-950/60 border-cyan-400/30 text-cyan-200'
              : 'bg-emerald-500/16 border-white/65 text-[#0B5334]'
          }`}
        >
          <Navigation className="w-3 h-3" />
          <span>
            {activeNode.lat.toFixed(2)}°N, {activeNode.lon.toFixed(2)}°E
          </span>
        </div>
      </div>

      {/* Controls: Dropdown Selector + Search + Division Filter + Map Type Switcher */}
      <div className="p-3.5 sm:p-4 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {/* Direct District Dropdown */}
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/65 border-cyan-400/30 text-white'
                : 'glass-input text-slate-900'
            }`}
          >
            <MapPin
              className={`w-4 h-4 flex-shrink-0 ${
                isDark ? 'text-cyan-400' : 'text-[#0B5334]'
              }`}
            />
            <select
              id="interactive-map-district-select"
              value={normalizedSelected}
              onChange={(e) => handleDistrictPick(e.target.value)}
              aria-label={isBn ? 'জেলা নির্বাচন করুন' : 'Select District'}
              className="w-full bg-transparent text-xs sm:text-sm font-bold outline-none border-none cursor-pointer focus:ring-0"
            >
              {BANGLADESH_DISTRICTS.map((d) => (
                <option
                  key={d}
                  value={d}
                  className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}
                >
                  {isBn ? `${getDistrictNameBn(d)} (${d})` : `${d} — ${getDistrictNameBn(d)}`}
                </option>
              ))}
            </select>
          </div>

          {/* Live Search Input */}
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/65 border-white/15 text-white'
                : 'glass-input text-slate-900'
            }`}
          >
            <Search className="w-4 h-4 flex-shrink-0 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'জেলা খুঁজুন (যেমন: বগুড়া, সিলেট)...' : 'Search district...'}
              className={`w-full bg-transparent text-xs sm:text-sm font-medium outline-none border-none ${
                isDark ? 'placeholder-slate-400 text-white' : 'placeholder-slate-500 text-slate-900'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Division Filter Tabs + Live Map Layer Mode Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(Object.keys(DIVISION_META) as DivisionId[]).map((divId) => {
              const meta = DIVISION_META[divId];
              const active = activeDivision === divId;
              return (
                <button
                  key={divId}
                  type="button"
                  onClick={() => setActiveDivision(divId)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer border backdrop-blur-md ${
                    active
                      ? isDark
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-sm'
                        : 'glass-hero-emerald text-white shadow-sm'
                      : isDark
                      ? 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15'
                      : 'bg-white/40 text-slate-700 border-white/65 hover:bg-white/65 hover:text-[#0B5334]'
                  }`}
                >
                  {isBn ? meta.labelBn : meta.labelEn}
                </button>
              );
            })}
          </div>

          {/* Google Maps Satellite / Hybrid / Terrain / Map Mode Pills */}
          <div
            className={`inline-flex items-center gap-1 p-1 rounded-xl border backdrop-blur-md self-start sm:self-auto shrink-0 ${
              isDark
                ? 'bg-slate-900/75 border-cyan-400/25'
                : 'bg-white/40 border-white/65'
            }`}
          >
            {MAP_MODE_OPTIONS.map((mode) => {
              const isModeActive = mapTypeId === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setMapTypeId(mode.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isModeActive
                      ? isDark
                        ? 'bg-cyan-400 text-slate-950 shadow-xs'
                        : 'glass-hero-emerald text-white shadow-xs'
                      : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-700 hover:text-[#0B5334]'
                  }`}
                >
                  {isBn ? mode.labelBn : mode.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search quick-pick strip when searching */}
        {searchQuery.trim() && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {matchingDistricts.slice(0, 8).map((d) => (
              <button
                key={d.name}
                type="button"
                onClick={() => {
                  handleDistrictPick(d.name);
                  setSearchQuery('');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  d.name === normalizedSelected
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : isDark
                    ? 'bg-slate-800 text-cyan-200 border-cyan-400/30 hover:bg-slate-700'
                    : 'bg-emerald-50 text-[#0B5334] border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                {isBn ? d.nameBn : d.name}
              </button>
            ))}
            {matchingDistricts.length === 0 && (
              <span className="text-xs text-slate-400">
                {isBn ? 'কোনো জেলা পাওয়া যায়নি' : 'No matching district'}
              </span>
            )}
          </div>
        )}

        {/* Live Google Maps Satellite Viewport (Explicit Non-Zero Height per CF2) */}
        <div
          className={`relative rounded-2xl border overflow-hidden ${
            compact ? 'h-[330px] sm:h-[370px]' : 'h-[380px] sm:h-[450px]'
          } ${
            isDark
              ? 'bg-[#050C1B] border-cyan-400/25'
              : 'bg-slate-900 border-emerald-300/80 shadow-inner'
          }`}
        >
          {/* Floating Active District Badge + Camera Controls */}
          <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2 pointer-events-none">
            <div
              className={`pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border backdrop-blur-md shadow-md ${
                isDark
                  ? 'bg-slate-950/85 border-cyan-400/40 text-white'
                  : 'bg-white/90 border-emerald-200 text-slate-900'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: activeNode.color }}
              />
              <div className="leading-tight">
                <span className="text-xs font-black block">
                  {isBn ? activeNode.nameBn : activeNode.name}
                </span>
                <span
                  className={`text-[10px] font-medium block ${
                    isDark ? 'text-cyan-200/85' : 'text-slate-600'
                  }`}
                >
                  {isBn
                    ? `${DIVISION_META[activeNode.division].labelBn} বিভাগ`
                    : `${activeNode.division} Division`}
                  {typeof liveTemp === 'number'
                    ? ` · ${isBn ? toBnDigits(liveTemp) : liveTemp}°C`
                    : ''}
                </span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleFocusActive}
                title={isBn ? 'নির্বাচিত জেলায় জুম করুন' : 'Zoom to selected district'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold backdrop-blur-md shadow-md transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-950/85 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20'
                    : 'bg-white/90 border-emerald-200 text-[#0B5334] hover:bg-emerald-50'
                }`}
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isBn ? 'জেলায় জুম' : 'Focus'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetOverview}
                title={isBn ? 'পুরো বাংলাদেশ দেখুন (৬৪ জেলা)' : 'Fit all 64 districts'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold backdrop-blur-md shadow-md transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-950/85 border-white/20 text-white hover:bg-white/10'
                    : 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isBn ? 'পুরো দেশ' : 'All BD'}</span>
              </button>
            </div>
          </div>

          {isMapFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-900/95 text-slate-200">
              <AlertTriangle className="w-9 h-9 text-amber-400 mb-2.5" />
              <p className="text-sm font-bold text-white">
                {isBn
                  ? 'লাইভ গুগল স্যাটেলাইট ম্যাপ লোড করা যায়নি'
                  : 'Unable to load Live Google Satellite Map'}
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                {isBn
                  ? 'নেটওয়ার্ক সংযোগ বা Google Maps API কী ও কোটা যাচাই করুন। উপরের তালিকা থেকে জেলা নির্বাচন চালু আছে।'
                  : 'Please check your network or Google Maps API key/quota. District selection via the dropdown remains active.'}
              </p>
            </div>
          ) : (
            <>
              {isMapLoading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs pointer-events-none">
                  <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-cyan-400/30 text-white text-xs font-bold shadow-lg">
                    <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                    <span>
                      {isBn ? 'লাইভ স্যাটেলাইট চিত্র লোড হচ্ছে...' : 'Loading live satellite map...'}
                    </span>
                  </div>
                </div>
              )}

              <GoogleMap
                id={mapInstanceId}
                mapId="DEMO_MAP_ID"
                mapTypeId={mapTypeId}
                defaultCenter={BD_OVERVIEW_CENTER}
                defaultZoom={BD_OVERVIEW_ZOOM}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={true}
                fullscreenControl={true}
                zoomControl={true}
                scaleControl={true}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <MapCameraSync
                  mapIdKey={mapInstanceId}
                  lat={activeNode.lat}
                  lng={activeNode.lon}
                  focusSeq={focusSeq}
                  resetSeq={resetSeq}
                />

                {visibleMarkers.map((node) => (
                  <DistrictMarkerItem
                    key={node.name}
                    node={node}
                    isSelected={node.name === normalizedSelected}
                    isInfoOpen={infoWindowDistrict === node.name}
                    isBn={isBn}
                    isDark={isDark}
                    liveTemp={node.name === normalizedSelected ? liveTemp : undefined}
                    onSelect={handleDistrictPick}
                    onCloseInfo={handleCloseInfo}
                  />
                ))}
              </GoogleMap>
            </>
          )}
        </div>

        {/* Selected District Live Agro-Telemetry Strip */}
        <div
          className={`rounded-2xl p-3 border grid grid-cols-2 sm:grid-cols-4 gap-2.5 ${
            isDark
              ? 'bg-slate-900/65 backdrop-blur-md border-cyan-400/20'
              : 'glass-panel-subtle'
          }`}
        >
          <div className="min-w-0">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                isDark ? 'text-cyan-300' : 'text-slate-500'
              }`}
            >
              <Layers className="w-3 h-3" />
              {isBn ? 'কৃষি অঞ্চল (AEZ)' : 'Agro Zone'}
            </span>
            <span
              className={`text-xs font-extrabold block truncate mt-0.5 ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
              title={isBn ? landData.aezNameBn : landData.aezNameEn}
            >
              {isBn ? landData.aezNameBn : landData.aezNameEn}
            </span>
          </div>

          <div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                isDark ? 'text-emerald-300' : 'text-slate-500'
              }`}
            >
              <Leaf className="w-3 h-3" />
              {isBn ? 'মাটির pH' : 'Soil pH'}
            </span>
            <span
              className={`text-xs font-black font-mono-tabular block mt-0.5 ${
                isDark ? 'text-white' : 'text-[#0B5334]'
              }`}
            >
              {isBn ? toBnDigits(landData.soilPh) : landData.soilPh} ·{' '}
              <span className="font-sans font-semibold text-[11px]">
                {isBn ? landData.soilPhStatusBn : landData.soilPhStatusEn}
              </span>
            </span>
          </div>

          <div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                isDark ? 'text-sky-300' : 'text-slate-500'
              }`}
            >
              <Droplets className="w-3 h-3" />
              {isBn ? 'মাটির আর্দ্রতা' : 'Soil Moisture'}
            </span>
            <span
              className={`text-xs font-black font-mono-tabular block mt-0.5 ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {isBn ? `${toBnDigits(landData.soilMoisture)}%` : `${landData.soilMoisture}%`}
            </span>
          </div>

          <div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                isDark ? 'text-amber-300' : 'text-slate-500'
              }`}
            >
              <Compass className="w-3 h-3" />
              {isBn ? 'অবস্থান ও কন্ডিশন' : 'Sky & NDVI'}
            </span>
            <span
              className={`text-xs font-bold block truncate mt-0.5 ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {liveCondition
                ? liveCondition
                : `NDVI ${isBn ? toBnDigits(landData.ndvi.toFixed(2)) : landData.ndvi.toFixed(2)}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
