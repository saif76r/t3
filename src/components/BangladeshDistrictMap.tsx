import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
} from 'lucide-react';
import { Language } from '../types';
import { BANGLADESH_DISTRICTS, getDistrictNameBn } from '../data/bangladeshAgriData';
import { DISTRICT_COORDINATES } from '../services/modisService';
import { getDistrictLandData } from '../data/weatherData';
import { toBnDigits } from '../utils/agronomicEngine';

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
const DISTRICT_FOCUS_ZOOM = 12;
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
  const lastResetSeq = useRef(resetSeq);
  const hasCenteredInitial = useRef(false);

  useEffect(() => {
    if (!map) return;
    if (!hasCenteredInitial.current) {
      hasCenteredInitial.current = true;
      map.setCenter({ lat, lng });
      map.setZoom(DISTRICT_FOCUS_ZOOM);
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

interface SelectedDistrictMarkerProps {
  node: DistrictNode;
  isInfoOpen: boolean;
  isBn: boolean;
  liveTemp?: number;
  onSelect: (districtName: string) => void;
  onCloseInfo: () => void;
}

const formatBnDigits = (val: number | string) =>
  String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

const SelectedDistrictMarker: React.FC<SelectedDistrictMarkerProps> = React.memo(
  ({ node, isInfoOpen, isBn, liveTemp, onSelect, onCloseInfo }) => {
    const [markerRef, marker] = useAdvancedMarkerRef();
    const land = useMemo(
      () => (isInfoOpen ? getDistrictLandData(node.name) : null),
      [isInfoOpen, node.name]
    );

    const handleClick = useCallback(() => {
      onSelect(node.name);
    }, [node.name, onSelect]);

    const displayName = isBn ? node.nameBn : node.name;

    return (
      <>
        <AdvancedMarker
          ref={markerRef}
          position={{ lat: node.lat, lng: node.lon }}
          onClick={handleClick}
          title={displayName}
          zIndex={100}
        >
          <div className="flex flex-col items-center">
            <span className="mb-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-extrabold shadow-md border border-white/90 whitespace-nowrap">
              {displayName}
            </span>
            <Pin
              background="#DC2626"
              borderColor="#FFFFFF"
              glyphColor="#FFFFFF"
              scale={1.35}
            />
          </div>
        </AdvancedMarker>

        {isInfoOpen && marker && land && (
          <InfoWindow anchor={marker} maxWidth={250} onCloseClick={onCloseInfo}>
            <div className="p-1 text-slate-900 min-w-[180px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-sm text-red-700">
                  {displayName}
                </span>
                {typeof liveTemp === 'number' && (
                  <span className="text-xs font-extrabold font-mono bg-red-50 text-red-700 border border-red-200 px-1.5 py-0.5 rounded">
                    {isBn ? `${formatBnDigits(liveTemp)}°C` : `${liveTemp}°C`}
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
                  <span className="font-bold text-slate-800">
                    {isBn ? formatBnDigits(land.soilPh) : land.soilPh}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">
                    {isBn ? 'আর্দ্রতা' : 'Moisture'}
                  </span>
                  <span className="font-bold text-slate-800">
                    {isBn ? `${formatBnDigits(land.soilMoisture)}%` : `${land.soilMoisture}%`}
                  </span>
                </div>
              </div>
              <p className="text-[10px] font-mono text-slate-400 mt-1.5">
                {isBn
                  ? `${formatBnDigits(node.lat.toFixed(4))}°উঃ, ${formatBnDigits(node.lon.toFixed(4))}°পূঃ`
                  : `${node.lat.toFixed(4)}°N, ${node.lon.toFixed(4)}°E`}
              </p>
            </div>
          </InfoWindow>
        )}
      </>
    );
  }
);

SelectedDistrictMarker.displayName = 'SelectedDistrictMarker';

/* -------------------------------------------------------------------------- */
/* FREE HIGH-RESOLUTION SATELLITE & MAP (Leaflet + Esri / Carto, No API Key)  */
/* -------------------------------------------------------------------------- */
interface FreeHighResSatelliteMapProps {
  activeNode: DistrictNode;
  mapTypeId: GoogleMapTypeId;
  isDark: boolean;
  isBn: boolean;
  liveTemp?: number;
  focusSeq: number;
  resetSeq: number;
}

const createRedLocationDivIcon = (labelText: string) =>
  L.divIcon({
    className: 'krishi-red-location-pin',
    html: `
      <div style="width:150px;display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
        <div style="position:relative;width:36px;height:44px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.45));">
          <span style="position:absolute;bottom:1px;width:16px;height:16px;border-radius:9999px;background:rgba(220,38,38,0.4);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <svg viewBox="0 0 36 46" width="36" height="44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M18 2C9.716 2 3 8.716 3 17c0 10.5 15 26 15 26s15-15.5 15-26C33 8.716 26.284 2 18 2z" fill="#DC2626" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
            <circle cx="18" cy="17" r="6" fill="#FFFFFF"/>
            <circle cx="18" cy="17" r="2.6" fill="#991B1B"/>
          </svg>
        </div>
        <span style="margin-top:3px;padding:2px 9px;border-radius:9999px;background:rgba(220,38,38,0.94);color:#FFFFFF;font-family:'Plus Jakarta Sans','Hind Siliguri',sans-serif;font-size:11px;font-weight:800;line-height:1.25;border:1.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(0,0,0,0.35);white-space:nowrap;">
          ${labelText}
        </span>
      </div>
    `,
    iconSize: [150, 72],
    iconAnchor: [75, 43],
    popupAnchor: [0, -38],
  });

const FreeHighResSatelliteMap: React.FC<FreeHighResSatelliteMapProps> = ({
  activeNode,
  mapTypeId,
  isDark,
  isBn,
  liveTemp,
  focusSeq,
  resetSeq,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const lastResetSeqRef = useRef(resetSeq);
  const lastFocusKeyRef = useRef<string>('');
  const hasMountedRef = useRef(false);

  const landData = useMemo(() => getDistrictLandData(activeNode.name), [activeNode.name]);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [activeNode.lat, activeNode.lon],
      zoom: DISTRICT_FOCUS_ZOOM,
      minZoom: 6,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      labelsLayerRef.current = null;
      markerRef.current = null;
      lastFocusKeyRef.current = '';
      hasMountedRef.current = false;
    };
  }, []);

  // Update high-resolution tile layer when mapTypeId, isDark, or language (isBn) changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }
    if (labelsLayerRef.current) {
      map.removeLayer(labelsLayerRef.current);
      labelsLayerRef.current = null;
    }

    let baseUrl =
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    let attribution = 'Tiles © Esri &mdash; World Imagery';
    let needsOverlayLabels = false;

    if (mapTypeId === 'hybrid') {
      baseUrl =
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = 'Satellite © Esri · Boundaries © Esri';
      needsOverlayLabels = true;
    } else if (mapTypeId === 'satellite') {
      baseUrl =
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = 'Satellite © Esri';
    } else if (mapTypeId === 'terrain') {
      baseUrl =
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';
      attribution = 'Topo © Esri';
    } else {
      if (isDark) {
        baseUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
        attribution = '© OpenStreetMap · © CARTO';
      } else if (isBn) {
        // OpenStreetMap renders native Bengali script labels across Bangladesh
        baseUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
        attribution = '© OpenStreetMap';
      } else {
        baseUrl = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
        attribution = '© OpenStreetMap · © CARTO';
      }
    }

    const baseLayer = L.tileLayer(baseUrl, {
      attribution,
      maxZoom: 18,
      maxNativeZoom: 18,
    }).addTo(map);
    baseLayerRef.current = baseLayer;

    if (needsOverlayLabels) {
      const labelsLayer = L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          maxNativeZoom: 18,
          pane: 'overlayPane',
        }
      ).addTo(map);
      labelsLayerRef.current = labelsLayer;
    }
  }, [mapTypeId, isDark, isBn]);

  // Render ONLY the single red marker for the user-selected location & pan/fly to it
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const displayName = isBn ? activeNode.nameBn : activeNode.name;
    const divisionLabel = isBn
      ? `${DIVISION_META[activeNode.division].labelBn} বিভাগ`
      : `${activeNode.division} Division`;
    const tempDisplay =
      typeof liveTemp === 'number'
        ? isBn
          ? `${formatBnDigits(liveTemp)}°C`
          : `${liveTemp}°C`
        : '';
    const phDisplay = isBn ? formatBnDigits(landData.soilPh) : String(landData.soilPh);
    const moistureDisplay = isBn
      ? `${formatBnDigits(landData.soilMoisture)}%`
      : `${landData.soilMoisture}%`;
    const coordDisplay = isBn
      ? `${formatBnDigits(activeNode.lat.toFixed(4))}°উঃ, ${formatBnDigits(activeNode.lon.toFixed(4))}°পূঃ`
      : `${activeNode.lat.toFixed(4)}°N, ${activeNode.lon.toFixed(4)}°E`;

    const popupHtml = `
      <div style="font-family:'Plus Jakarta Sans','Hind Siliguri',sans-serif;min-width:175px;color:#0F172A;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:14px;color:#B91C1C;">${displayName}</strong>
          ${
            tempDisplay
              ? `<span style="font-size:11px;font-weight:800;background:#FEF2F2;color:#B91C1C;border:1px solid #FECACA;padding:2px 6px;border-radius:6px;">${tempDisplay}</span>`
              : ''
          }
        </div>
        <div style="font-size:11px;color:#64748B;margin-top:2px;font-weight:600;">
          ${divisionLabel}
        </div>
        <div style="margin-top:8px;padding-top:6px;border-top:1px solid #E2E8F0;display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;">
          <div><span style="color:#94A3B8;display:block;font-size:10px;">${isBn ? 'মাটির pH' : 'Soil pH'}</span><strong>${phDisplay}</strong></div>
          <div><span style="color:#94A3B8;display:block;font-size:10px;">${isBn ? 'আর্দ্রতা' : 'Moisture'}</span><strong>${moistureDisplay}</strong></div>
        </div>
        <div style="font-size:10px;color:#94A3B8;margin-top:6px;font-family:monospace;">
          ${coordDisplay}
        </div>
      </div>
    `;

    const redIcon = createRedLocationDivIcon(displayName);

    if (!markerRef.current) {
      markerRef.current = L.marker([activeNode.lat, activeNode.lon], {
        icon: redIcon,
        title: displayName,
      })
        .addTo(map)
        .bindPopup(popupHtml);
    } else {
      markerRef.current.setLatLng([activeNode.lat, activeNode.lon]);
      markerRef.current.setIcon(redIcon);
      markerRef.current.setPopupContent(popupHtml);
    }

    const focusKey = `${activeNode.name}:${focusSeq}`;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      lastFocusKeyRef.current = focusKey;
      map.setView([activeNode.lat, activeNode.lon], DISTRICT_FOCUS_ZOOM, { animate: false });
      return;
    }

    if (lastFocusKeyRef.current !== focusKey) {
      lastFocusKeyRef.current = focusKey;
      map.flyTo([activeNode.lat, activeNode.lon], DISTRICT_FOCUS_ZOOM, {
        duration: 0.85,
        easeLinearity: 0.25,
      });
    }
  }, [activeNode, isBn, liveTemp, landData, focusSeq]);

  // Handle "All BD" overview zoom-out
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (lastResetSeqRef.current === resetSeq) return;
    lastResetSeqRef.current = resetSeq;
    map.flyTo([BD_OVERVIEW_CENTER.lat, BD_OVERVIEW_CENTER.lng], BD_OVERVIEW_ZOOM, {
      duration: 0.8,
    });
  }, [resetSeq]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      aria-label={
        isBn
          ? `${activeNode.nameBn} জেলার লাইভ স্যাটেলাইট মানচিত্র`
          : `Live satellite map for ${activeNode.name}`
      }
    />
  );
};

interface BangladeshDistrictMapProps {
  language: Language;
  selectedDistrict: string;
  onSelectDistrict: (district: string) => void;
  variant?: 'light' | 'dark';
  compact?: boolean;
  liveTemp?: number;
  liveCondition?: string;
  liveSoilMoisture?: number | null;
}

export const BangladeshDistrictMap: React.FC<BangladeshDistrictMapProps> = ({
  language,
  selectedDistrict,
  onSelectDistrict,
  variant = 'light',
  compact = false,
  liveTemp,
  liveCondition,
  liveSoilMoisture,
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

  const useFreeSatelliteFallback =
    !hasMapsApiKey ||
    isQuotaExceeded ||
    hasDomMapError ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  const isMapLoading =
    !useFreeSatelliteFallback &&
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
                ? 'শুধুমাত্র আপনার নির্বাচিত অবস্থান লাল পিনে দেখানো হচ্ছে'
                : 'Showing only your selected location with a red marker pin'}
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
          <Navigation className="w-3 h-3 text-red-500" />
          <span>
            {isBn
              ? `${toBnDigits(activeNode.lat.toFixed(2))}°উঃ, ${toBnDigits(activeNode.lon.toFixed(2))}°পূঃ`
              : `${activeNode.lat.toFixed(2)}°N, ${activeNode.lon.toFixed(2)}°E`}
          </span>
        </div>
      </div>

      {/* Controls: Dropdown Selector + Search + Division Filter + Map Type Switcher */}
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
            <MapPin className="w-4 h-4 flex-shrink-0 text-red-500" />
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
                  {isBn ? getDistrictNameBn(d) : d}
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

        {/* Row 2: Map Layer Mode Switcher + Selected Location Badge */}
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
            className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-lg border ${
              isDark
                ? 'bg-red-500/15 border-red-400/35 text-red-200'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" />
            <span>{isBn ? activeNode.nameBn : activeNode.name}</span>
          </span>
        </div>

        {/* Quick-Pick Chips when searching or filtering by division */}
        {(searchQuery.trim() || activeDivision !== 'All') && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {matchingDistricts.slice(0, 12).map((d) => (
              <button
                key={d.name}
                type="button"
                onClick={() => {
                  handleDistrictPick(d.name);
                  setSearchQuery('');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  d.name === normalizedSelected
                    ? 'bg-red-600 text-white border-red-600 shadow-xs'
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

        {/* Map Viewport Container (Explicit Non-Zero Height per CF2 + isolated stacking context) */}
        <div
          ref={mapViewportRef}
          className={`relative isolate rounded-2xl border overflow-hidden ${
            compact ? 'h-[340px] sm:h-[380px]' : 'h-[400px] sm:h-[460px]'
          } ${
            isDark
              ? 'bg-[#050C1B] border-cyan-400/25'
              : 'bg-slate-900 border-emerald-300/80 shadow-inner'
          }`}
        >
          {/* Top-Left Active District Badge */}
          <div className="absolute top-2.5 left-2.5 z-[900] max-w-[calc(100%-64px)] pointer-events-none">
            <div
              className={`pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl backdrop-blur-md border shadow-md ${
                isDark
                  ? 'bg-black/60 border-red-400/45 text-white'
                  : 'bg-white/88 border-white/85 text-slate-900'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-red-400/40 flex-shrink-0" />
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

          {/* Bottom-Left Camera Controls */}
          <div className="absolute bottom-3 left-2.5 z-[900] flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={handleFocusActive}
              title={isBn ? 'নির্বাচিত জেলায় জুম করুন' : 'Zoom to selected location'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md border text-[11px] font-bold shadow-md transition-all cursor-pointer ${
                isDark
                  ? 'bg-black/60 border-red-400/45 text-red-200 hover:bg-black/75'
                  : 'bg-white/88 border-white/85 text-red-700 hover:bg-white'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5 text-red-500" />
              <span>{isBn ? 'অবস্থানে জুম' : 'Focus'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetOverview}
              title={isBn ? 'পুরো বাংলাদেশ দেখুন' : 'Overview Bangladesh'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md border text-[11px] font-bold shadow-md transition-all cursor-pointer ${
                isDark
                  ? 'bg-black/60 border-white/25 text-white hover:bg-black/75'
                  : 'bg-white/88 border-white/85 text-slate-700 hover:bg-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isBn ? 'পুরো দেশ' : 'All BD'}</span>
            </button>
          </div>

          {useFreeSatelliteFallback ? (
            <FreeHighResSatelliteMap
              activeNode={activeNode}
              mapTypeId={mapTypeId}
              isDark={isDark}
              isBn={isBn}
              liveTemp={liveTemp}
              focusSeq={focusSeq}
              resetSeq={resetSeq}
            />
          ) : (
            <>
              {isMapLoading && (
                <div className="absolute inset-0 z-[900] flex items-center justify-center bg-slate-950/55 backdrop-blur-xs pointer-events-none">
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
                defaultCenter={{ lat: activeNode.lat, lng: activeNode.lon }}
                defaultZoom={DISTRICT_FOCUS_ZOOM}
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

                <SelectedDistrictMarker
                  node={activeNode}
                  isInfoOpen={infoWindowDistrict === activeNode.name}
                  isBn={isBn}
                  liveTemp={liveTemp}
                  onSelect={handleDistrictPick}
                  onCloseInfo={handleCloseInfo}
                />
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
              {(() => {
                const smVal =
                  typeof liveSoilMoisture === 'number' && Number.isFinite(liveSoilMoisture)
                    ? Math.round(liveSoilMoisture)
                    : landData.soilMoisture;
                return isBn ? `${toBnDigits(smVal)}%` : `${smVal}%`;
              })()}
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
