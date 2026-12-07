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
  ColorScheme,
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
  Map as MapIcon,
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
const BD_BOUNDS = {
  north: 26.64,
  south: 20.74,
  east: 92.68,
  west: 88.01,
};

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
  { id: 'satellite', labelBn: 'স্যাটেলাইট', labelEn: 'Satellite' },
  { id: 'terrain', labelBn: 'ভূপ্রকৃতি', labelEn: 'Terrain' },
  { id: 'roadmap', labelBn: 'রোড ম্যাপ', labelEn: 'Map' },
];

// Geographic outline of Bangladesh [lat, lon] projected identically to district markers
const BD_BORDER_GEO: [number, number][] = [
  [26.62, 88.42],
  [26.46, 88.88],
  [26.25, 89.05],
  [26.32, 89.45],
  [26.15, 89.84],
  [25.68, 89.85],
  [25.25, 89.88],
  [25.18, 90.35],
  [25.17, 90.95],
  [25.19, 91.55],
  [25.16, 92.18],
  [24.94, 92.48],
  [24.55, 92.22],
  [24.22, 91.95],
  [24.16, 91.52],
  [23.75, 91.28],
  [23.22, 91.38],
  [23.16, 91.68],
  [23.54, 92.12],
  [23.62, 92.42],
  [22.78, 92.45],
  [22.25, 92.58],
  [21.65, 92.42],
  [21.18, 92.28],
  [20.78, 92.32],
  [21.02, 92.12],
  [21.48, 91.92],
  [22.15, 91.85],
  [22.72, 91.48],
  [22.78, 91.12],
  [22.45, 90.85],
  [22.02, 90.65],
  [21.85, 90.18],
  [21.72, 89.65],
  [21.68, 89.15],
  [22.18, 88.95],
  [22.85, 88.92],
  [23.45, 88.65],
  [23.95, 88.58],
  [24.35, 88.45],
  [24.65, 88.06],
  [24.98, 88.24],
  [25.26, 88.58],
  [25.65, 88.42],
  [26.18, 88.24],
];

// Stylized major river paths [lat, lon]
const BD_RIVERS_GEO: [number, number][][] = [
  // Jamuna -> Padma -> Lower Meghna
  [
    [26.1, 89.72],
    [25.4, 89.68],
    [24.8, 89.76],
    [24.1, 89.74],
    [23.72, 89.84],
    [23.38, 90.35],
    [22.95, 90.65],
    [22.32, 90.78],
  ],
  // Padma West (Ganges entry)
  [
    [24.48, 88.2],
    [24.22, 88.75],
    [23.95, 89.32],
    [23.72, 89.84],
  ],
  // Upper Meghna / Surma
  [
    [24.95, 92.22],
    [24.88, 91.75],
    [24.42, 91.15],
    [23.95, 90.92],
    [23.45, 90.62],
    [22.95, 90.65],
  ],
];

const SVG_W = 500;
const SVG_H = 560;
const GEO_MIN_LAT = 20.55;
const GEO_MAX_LAT = 26.82;
const GEO_MIN_LON = 87.85;
const GEO_MAX_LON = 92.85;

function projectGeo(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - GEO_MIN_LON) / (GEO_MAX_LON - GEO_MIN_LON)) * (SVG_W - 60) + 30;
  const y = ((GEO_MAX_LAT - lat) / (GEO_MAX_LAT - GEO_MIN_LAT)) * (SVG_H - 60) + 30;
  return { x, y };
}

const BD_BORDER_SVG_PATH =
  BD_BORDER_GEO.map(([lat, lon], idx) => {
    const { x, y } = projectGeo(lat, lon);
    return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ') + ' Z';

const BD_RIVER_SVG_PATHS = BD_RIVERS_GEO.map((pts) =>
  pts
    .map(([lat, lon], idx) => {
      const { x, y } = projectGeo(lat, lon);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ')
);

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
  const hasFittedInitialBounds = useRef(false);

  useEffect(() => {
    if (!map || hasFittedInitialBounds.current) return;
    hasFittedInitialBounds.current = true;
    map.fitBounds(BD_BOUNDS, { top: 52, right: 20, bottom: 52, left: 20 });
  }, [map]);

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
    map.fitBounds(BD_BOUNDS, { top: 52, right: 20, bottom: 52, left: 20 });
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
    const land = useMemo(
      () => (isInfoOpen ? getDistrictLandData(node.name) : null),
      [isInfoOpen, node.name]
    );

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
            scale={isSelected ? 1.3 : 0.85}
          />
        </AdvancedMarker>

        {isSelected && isInfoOpen && marker && land && (
          <InfoWindow anchor={marker} maxWidth={250} onCloseClick={onCloseInfo}>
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
  const [isQuotaExceeded, setIsQuotaExceeded] = useState<boolean>(false);
  const [hasDomMapError, setHasDomMapError] = useState<boolean>(false);
  const [svgZoomed, setSvgZoomed] = useState<boolean>(false);
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null);
  const mapViewportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onQuotaExceeded = () => setIsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Detect Google Maps inline error container (.gm-err-container) if an API key/quota error renders after load
  useEffect(() => {
    const el = mapViewportRef.current;
    if (!el || typeof MutationObserver === 'undefined') return;
    const checkErr = () => {
      if (el.querySelector('.gm-err-container')) {
        setHasDomMapError(true);
      }
    };
    checkErr();
    const observer = new MutationObserver(checkErr);
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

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
      setSvgZoomed(true);
    },
    [onSelectDistrict]
  );

  const handleCloseInfo = useCallback(() => {
    setInfoWindowDistrict(null);
  }, []);

  const handleResetOverview = () => {
    setInfoWindowDistrict(null);
    setSvgZoomed(false);
    setResetSeq((s) => s + 1);
  };

  const handleFocusActive = () => {
    setInfoWindowDistrict(normalizedSelected);
    setSvgZoomed(true);
    setFocusSeq((s) => s + 1);
  };

  const isMapFailed =
    !hasMapsApiKey ||
    isQuotaExceeded ||
    hasDomMapError ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  const isMapLoading =
    !isMapFailed &&
    hasMapsApiKey &&
    (apiStatus === APILoadingStatus.LOADING || apiStatus === APILoadingStatus.NOT_LOADED);

  // Dynamic SVG viewBox for smooth Focus / All BD on fallback Geo-Map
  const svgViewBox = useMemo(() => {
    if (!svgZoomed) return `0 0 ${SVG_W} ${SVG_H}`;
    const pt = projectGeo(activeNode.lat, activeNode.lon);
    const zoomW = 210;
    const zoomH = 235;
    const minX = Math.max(0, Math.min(SVG_W - zoomW, pt.x - zoomW / 2));
    const minY = Math.max(0, Math.min(SVG_H - zoomH, pt.y - zoomH / 2));
    return `${minX.toFixed(1)} ${minY.toFixed(1)} ${zoomW} ${zoomH}`;
  }, [svgZoomed, activeNode]);

  const svgBackdropTheme = useMemo(() => {
    if (mapTypeId === 'roadmap') {
      return isDark
        ? {
            bg: '#081526',
            landFill: '#10243C',
            landStroke: '#38BDF8',
            riverStroke: '#0EA5E9',
            gridStroke: 'rgba(148,163,184,0.12)',
          }
        : {
            bg: '#E8F2EC',
            landFill: '#D4EAE0',
            landStroke: '#0B5334',
            riverStroke: '#38BDF8',
            gridStroke: 'rgba(15,23,42,0.08)',
          };
    }
    if (mapTypeId === 'terrain') {
      return {
        bg: '#071B16',
        landFill: '#12382C',
        landStroke: '#6EE7B7',
        riverStroke: '#38BDF8',
        gridStroke: 'rgba(110,231,183,0.1)',
      };
    }
    // hybrid / satellite orbital backdrop
    return {
      bg: '#040F1E',
      landFill: '#0B282B',
      landStroke: '#22D3EE',
      riverStroke: '#0284C7',
      gridStroke: 'rgba(34,211,238,0.1)',
    };
  }, [mapTypeId, isDark]);

  return (
    <div
      className={`rounded-3xl overflow-hidden transition-all ${
        isDark ? 'glass-dark-orbital text-white' : 'glass-panel text-slate-900'
      }`}
    >
      {/* Header Bar */}
      <div
        className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 ${
          isDark
            ? 'border-white/12 bg-white/[0.04]'
            : 'border-slate-900/10 bg-white/40'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isDark
                ? 'bg-cyan-400/15 border border-cyan-300/35 text-cyan-300'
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
                ? 'যেকোনো জেলায় ক্লিক বা সার্চ করে জুম ও আবহাওয়া দেখুন'
                : 'Click any district pin or search to inspect soil & weather'}
            </p>
          </div>
        </div>

        <div
          className={`hidden sm:flex items-center gap-1.5 text-[11px] font-mono-tabular px-2.5 py-1 rounded-lg border flex-shrink-0 ${
            isDark
              ? 'bg-white/8 border-cyan-400/30 text-cyan-200'
              : 'bg-emerald-500/10 border-emerald-500/20 text-[#0B5334]'
          }`}
        >
          <Navigation className="w-3 h-3" />
          <span>
            {activeNode.lat.toFixed(2)}°N, {activeNode.lon.toFixed(2)}°E
          </span>
        </div>
      </div>

      {/* Controls: Dropdown Selector + Search + Stacked Division Filter + Map Type Switcher */}
      <div className="p-3.5 sm:p-4 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {/* Direct District Dropdown */}
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${
              isDark
                ? 'bg-white/8 backdrop-blur-md border-white/15 text-white'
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
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${
              isDark
                ? 'bg-white/8 backdrop-blur-md border-white/15 text-white'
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

        {/* Row 1: Division Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={isBn ? 'বিভাগ ফিল্টার' : 'Division filter'}>
          {(Object.keys(DIVISION_META) as DivisionId[]).map((divId) => {
            const meta = DIVISION_META[divId];
            const active = activeDivision === divId;
            return (
              <button
                key={divId}
                type="button"
                onClick={() => setActiveDivision(divId)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                  active
                    ? isDark
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-sm'
                      : 'glass-hero-emerald text-white shadow-sm'
                    : isDark
                    ? 'bg-white/8 text-slate-200 border-white/15 hover:bg-white/14'
                    : 'bg-white/60 text-slate-700 border-slate-900/10 hover:bg-white/90 hover:text-[#0B5334]'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: active ? (isDark ? '#082F49' : '#D8E9A8') : meta.dotColor }}
                />
                <span>{isBn ? meta.labelBn : meta.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Map Layer Mode Switcher + Visible Pin Count */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className={`inline-flex items-center gap-1 p-1 rounded-xl border overflow-x-auto no-scrollbar max-w-full ${
              isDark
                ? 'bg-white/8 border-white/15'
                : 'bg-white/60 border-slate-900/10'
            }`}
          >
            {MAP_MODE_OPTIONS.map((mode) => {
              const isModeActive = mapTypeId === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setMapTypeId(mode.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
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

          <span
            className={`text-[10px] font-bold font-mono-tabular px-2 py-1 rounded-lg border ${
              isDark
                ? 'bg-white/8 border-white/15 text-cyan-200'
                : 'bg-white/60 border-slate-900/10 text-slate-700'
            }`}
          >
            {isBn
              ? `${toBnDigits(matchingDistricts.length)} জেলা`
              : `${matchingDistricts.length} districts`}
          </span>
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

        {/* Map Viewport Container (Explicit Non-Zero Height per CF2) */}
        <div
          ref={mapViewportRef}
          className={`relative rounded-2xl border overflow-hidden ${
            compact ? 'h-[340px] sm:h-[380px]' : 'h-[400px] sm:h-[460px]'
          } ${
            isDark
              ? 'bg-[#050C1B] border-cyan-400/25'
              : 'bg-slate-900 border-emerald-300/80 shadow-inner'
          }`}
        >
          {/* Top-Left Active District Badge (bounded so it never touches Google's top-right Fullscreen control) */}
          <div className="absolute top-2.5 left-2.5 z-10 max-w-[calc(100%-64px)] pointer-events-none">
            <div
              className={`pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl backdrop-blur-md border shadow-md ${
                isDark
                  ? 'bg-black/48 border-cyan-400/40 text-white'
                  : 'bg-white/80 border-white/80 text-slate-900'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: activeNode.color }}
              />
              <div className="leading-tight min-w-0">
                <span className="text-xs font-black block truncate">
                  {isBn ? activeNode.nameBn : activeNode.name}
                </span>
                <span
                  className={`text-[10px] font-medium block truncate ${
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
          </div>

          {/* Bottom-Left Camera Controls (placed bottom-left to avoid overlapping Google's TOP_RIGHT fullscreen & BOTTOM_RIGHT zoom controls) */}
          <div className="absolute bottom-3 left-2.5 z-10 flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={handleFocusActive}
              title={isBn ? 'নির্বাচিত জেলায় জুম করুন' : 'Zoom to selected district'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md border text-[11px] font-bold shadow-md transition-all cursor-pointer ${
                isDark
                  ? 'bg-black/48 border-cyan-400/40 text-cyan-200 hover:bg-black/65'
                  : 'bg-white/80 border-white/80 text-[#0B5334] hover:bg-white'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>{isBn ? 'জেলায় জুম' : 'Focus'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetOverview}
              title={isBn ? 'পুরো বাংলাদেশ দেখুন (৬৪ জেলা)' : 'Fit all 64 districts'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md border text-[11px] font-bold shadow-md transition-all cursor-pointer ${
                isDark
                  ? 'bg-black/48 border-white/25 text-white hover:bg-black/65'
                  : 'bg-white/80 border-white/80 text-slate-700 hover:bg-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isBn ? 'পুরো দেশ' : 'All BD'}</span>
            </button>
          </div>

          {isMapFailed ? (
            /* High-Craft Interactive 64-District Bangladesh SVG Geo-Map Fallback (when offline or quota reached) */
            <div
              className="relative w-full h-full select-none overflow-hidden"
              style={{ backgroundColor: svgBackdropTheme.bg }}
            >
              <svg
                viewBox={svgViewBox}
                className="w-full h-full transition-all duration-500 ease-out"
                role="img"
                aria-label={
                  isBn
                    ? 'বাংলাদেশের ৬৪ জেলার ইন্টারেক্টিভ মানচিত্র'
                    : 'Interactive 64-district map of Bangladesh'
                }
              >
                <defs>
                  <radialGradient id={`bd-glow-${mapInstanceId}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={svgBackdropTheme.landStroke} stopOpacity="0.24" />
                    <stop offset="100%" stopColor={svgBackdropTheme.landStroke} stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle lat/lon telemetry grid */}
                {[21, 22, 23, 24, 25, 26].map((latLine) => {
                  const { y } = projectGeo(latLine, GEO_MIN_LON);
                  return (
                    <line
                      key={`lat-${latLine}`}
                      x1={0}
                      y1={y}
                      x2={SVG_W}
                      y2={y}
                      stroke={svgBackdropTheme.gridStroke}
                      strokeDasharray="3 5"
                      strokeWidth="1"
                    />
                  );
                })}
                {[88.5, 89.5, 90.5, 91.5, 92.5].map((lonLine) => {
                  const { x } = projectGeo(GEO_MIN_LAT, lonLine);
                  return (
                    <line
                      key={`lon-${lonLine}`}
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={SVG_H}
                      stroke={svgBackdropTheme.gridStroke}
                      strokeDasharray="3 5"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Ambient halo */}
                <circle
                  cx={SVG_W / 2}
                  cy={SVG_H / 2}
                  r={220}
                  fill={`url(#bd-glow-${mapInstanceId})`}
                />

                {/* Bangladesh National Landmass */}
                <path
                  d={BD_BORDER_SVG_PATH}
                  fill={svgBackdropTheme.landFill}
                  stroke={svgBackdropTheme.landStroke}
                  strokeWidth={svgZoomed ? 1.5 : 2.2}
                  strokeLinejoin="round"
                />

                {/* Major River Systems (Padma, Jamuna, Meghna) */}
                {BD_RIVER_SVG_PATHS.map((d, idx) => (
                  <path
                    key={`river-${idx}`}
                    d={d}
                    fill="none"
                    stroke={svgBackdropTheme.riverStroke}
                    strokeOpacity={0.55}
                    strokeWidth={svgZoomed ? 1.4 : 2.2}
                    strokeLinecap="round"
                  />
                ))}

                {/* Interactive District Pins */}
                {visibleMarkers.map((node) => {
                  const pt = projectGeo(node.lat, node.lon);
                  const isSel = node.name === normalizedSelected;
                  const isHov = hoveredDistrict === node.name;
                  return (
                    <g
                      key={node.name}
                      transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}
                      onClick={() => handleDistrictPick(node.name)}
                      onMouseEnter={() => setHoveredDistrict(node.name)}
                      onMouseLeave={() => setHoveredDistrict(null)}
                      className="cursor-pointer"
                    >
                      {isSel && (
                        <circle
                          r={svgZoomed ? 9 : 13}
                          fill={node.color}
                          fillOpacity={0.28}
                          className="animate-ping"
                        />
                      )}
                      <circle
                        r={isSel ? (svgZoomed ? 4.6 : 6.2) : isHov ? 5.2 : svgZoomed ? 3.2 : 3.8}
                        fill={isSel ? '#22D3EE' : node.color}
                        stroke="#FFFFFF"
                        strokeWidth={isSel ? 1.8 : 1.1}
                      />
                      {(isSel || isHov || svgZoomed) && (
                        <text
                          y={isSel ? -9 : -7}
                          textAnchor="middle"
                          fontSize={svgZoomed ? 7.5 : 9.5}
                          fontWeight={isSel ? 800 : 600}
                          fill={mapTypeId === 'roadmap' && !isDark ? '#0F172A' : '#F8FAFC'}
                          stroke={mapTypeId === 'roadmap' && !isDark ? '#FFFFFF' : '#040F1E'}
                          strokeWidth={svgZoomed ? 2.2 : 2.8}
                          paintOrder="stroke"
                          style={{ pointerEvents: 'none' }}
                        >
                          {isBn ? node.nameBn : node.name}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Selected District Floating Detail Card (bottom-right) */}
              <div
                className={`absolute bottom-3 right-2.5 z-10 max-w-[205px] rounded-xl backdrop-blur-md border px-2.5 py-2 shadow-lg ${
                  isDark || mapTypeId !== 'roadmap'
                    ? 'bg-black/48 border-cyan-400/35 text-white'
                    : 'bg-white/82 border-white/80 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold flex items-center gap-1 opacity-80">
                    <MapIcon className="w-3 h-3 text-cyan-400" />
                    {isBn ? 'জিও-মানচিত্র' : 'Geo-Map'}
                  </span>
                  <span className="text-[9px] font-mono opacity-75">
                    {activeNode.lat.toFixed(2)}°N, {activeNode.lon.toFixed(2)}°E
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                  <span className="opacity-80">
                    pH {isBn ? toBnDigits(landData.soilPh) : landData.soilPh}
                  </span>
                  <span className="font-bold text-emerald-400">
                    {isBn ? `আর্দ্রতা ${toBnDigits(landData.soilMoisture)}%` : `Moisture ${landData.soilMoisture}%`}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <>
              {isMapLoading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs pointer-events-none">
                  <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/50 backdrop-blur-md border border-cyan-400/35 text-white text-xs font-bold shadow-lg">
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
                colorScheme={
                  isDark && (mapTypeId === 'roadmap' || mapTypeId === 'terrain')
                    ? ColorScheme.DARK
                    : ColorScheme.LIGHT
                }
                backgroundColor={isDark ? '#050C1B' : '#E2E8F0'}
                defaultCenter={BD_OVERVIEW_CENTER}
                defaultZoom={BD_OVERVIEW_ZOOM}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={false}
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
              ? 'bg-white/[0.06] backdrop-blur-md border-white/14'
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
