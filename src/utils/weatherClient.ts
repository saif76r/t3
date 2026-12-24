/**
 * Copyright 2026 Scarlet (NASA Space Apps Challenge)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useEffect, useState } from 'react';
import {
  resolveDistrictAndCoord,
  findNearestDistrict,
  isWithinBangladesh,
  DistrictCoord,
} from '../services/modisService';
import { getDistrictWeather } from '../data/weatherData';
import { getDistrictNameBn } from '../data/bangladeshAgriData';

export interface DailyForecastItem {
  date: string;
  dayOfWeekIdx: number;
  tempMax: number;
  tempMin: number;
  temp: number;
  rainChance: number;
  rainMm: number;
  windSpeed: number;
  humidity: number;
  conditionEn: string;
  conditionBn: string;
  iconSrc: string;
}

export interface LiveWeatherPayload {
  success: boolean;
  source: 'met_norway_live' | 'open_meteo_live' | 'nasa_power_live';
  provider: string;
  district: string;
  coordinates: { lat: number; lon: number };
  observedAt: string;
  current: {
    temp: number;
    tempExact: number;
    feelsLike?: number;
    humidity: number;
    windSpeed: number;
    rainChance: number;
    cloudCover: number;
    conditionEn: string;
    conditionBn: string;
    iconSrc: string;
  };
  forecast7d: DailyForecastItem[];
  fetchedAt: string;
}

export interface LiveGpsLocation {
  lat: number;
  lon: number;
  accuracy?: number;
  inBangladesh: boolean;
  nearestDistrict: string | null;
  placeNameEn: string;
  placeNameBn: string;
  updatedAt: number;
}

export type GpsLocationMode = 'gps' | 'manual';
export type GpsStatus = 'idle' | 'locating' | 'active' | 'denied' | 'unavailable';

export interface GpsStateSnapshot {
  mode: GpsLocationMode;
  status: GpsStatus;
  location: LiveGpsLocation | null;
}

const CLIENT_CACHE_TTL_MS = 20 * 60 * 1000;
const GPS_CACHE_TTL_MS = 10 * 60 * 1000;
const GPS_MODE_STORAGE_KEY = 'krishi_location_mode';
const GPS_LOC_STORAGE_KEY = 'krishi_gps_location_v1';

const memoryCache = new Map<string, { expiresAt: number; payload: LiveWeatherPayload }>();
const inflightRequests = new Map<string, Promise<LiveWeatherPayload | null>>();

function readInitialMode(): GpsLocationMode {
  try {
    const saved = localStorage.getItem(GPS_MODE_STORAGE_KEY);
    return saved === 'manual' ? 'manual' : 'gps';
  } catch {
    return 'gps';
  }
}

function readCachedGpsLocation(): LiveGpsLocation | null {
  try {
    const raw = localStorage.getItem(GPS_LOC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveGpsLocation;
    if (
      parsed &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lon) &&
      Date.now() - (parsed.updatedAt || 0) < GPS_CACHE_TTL_MS
    ) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

let gpsState: GpsStateSnapshot = {
  mode: readInitialMode(),
  status: readCachedGpsLocation() ? 'active' : 'idle',
  location: readCachedGpsLocation(),
};

const gpsListeners = new Set<(snap: GpsStateSnapshot) => void>();
let gpsRequestInFlight: Promise<LiveGpsLocation | null> | null = null;
let hasAttemptedInitialGps = false;

function updateGpsState(partial: Partial<GpsStateSnapshot>) {
  gpsState = { ...gpsState, ...partial };
  gpsListeners.forEach((listener) => listener(gpsState));
}

async function reverseGeocodePlace(
  lat: number,
  lon: number,
  inBd: boolean,
  nearestDistrict: string | null
): Promise<{ en: string; bn: string }> {
  const defaultEn = nearestDistrict
    ? `${nearestDistrict}, Bangladesh`
    : `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`;
  const defaultBn = nearestDistrict
    ? `${getDistrictNameBn(nearestDistrict)}, বাংলাদেশ`
    : 'লাইভ জিপিএস অবস্থান';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
      { signal: controller.signal }
    );
    if (!res.ok) return { en: defaultEn, bn: defaultBn };
    const data = await res.json();
    const city = String(data?.city || data?.locality || '').trim();
    const subdivision = String(data?.principalSubdivision || '').trim();
    const country = String(data?.countryName || '').trim();

    if (inBd && nearestDistrict) {
      const distBn = getDistrictNameBn(nearestDistrict);
      const cityLower = city.toLowerCase();
      const distLower = nearestDistrict.toLowerCase();
      if (city && !cityLower.includes(distLower) && !distLower.includes(cityLower)) {
        return {
          en: `${city}, ${nearestDistrict}`,
          bn: `${distBn} (${city})`,
        };
      }
      return {
        en: `${nearestDistrict}, Bangladesh`,
        bn: `${distBn}, বাংলাদেশ`,
      };
    }

    const parts = [city || subdivision, country].filter(Boolean);
    if (parts.length > 0) {
      const label = parts.join(', ');
      return { en: label, bn: label };
    }
    return { en: defaultEn, bn: defaultBn };
  } catch {
    return { en: defaultEn, bn: defaultBn };
  } finally {
    clearTimeout(timer);
  }
}

export function setManualDistrictMode() {
  try {
    localStorage.setItem(GPS_MODE_STORAGE_KEY, 'manual');
  } catch {
    // ignore
  }
  updateGpsState({ mode: 'manual' });
}

export async function requestLiveGps(forceRefresh: boolean = true): Promise<LiveGpsLocation | null> {
  try {
    localStorage.setItem(GPS_MODE_STORAGE_KEY, 'gps');
  } catch {
    // ignore
  }
  updateGpsState({ mode: 'gps' });

  if (!forceRefresh && gpsState.location && Date.now() - gpsState.location.updatedAt < GPS_CACHE_TTL_MS) {
    updateGpsState({ status: 'active' });
    return gpsState.location;
  }

  if (gpsRequestInFlight) {
    return gpsRequestInFlight;
  }

  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    updateGpsState({ status: 'unavailable' });
    return null;
  }

  updateGpsState({ status: 'locating' });

  gpsRequestInFlight = new Promise<LiveGpsLocation | null>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Math.round(pos.coords.latitude * 10000) / 10000;
        const lon = Math.round(pos.coords.longitude * 10000) / 10000;
        const inBd = isWithinBangladesh(lat, lon);
        const nearestDistrict = inBd ? findNearestDistrict(lat, lon).district : null;

        const baseLoc: LiveGpsLocation = {
          lat,
          lon,
          accuracy: typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : undefined,
          inBangladesh: inBd,
          nearestDistrict,
          placeNameEn: nearestDistrict ? `${nearestDistrict}, Bangladesh` : 'Live GPS Location',
          placeNameBn: nearestDistrict ? `${getDistrictNameBn(nearestDistrict)}, বাংলাদেশ` : 'লাইভ জিপিএস অবস্থান',
          updatedAt: Date.now(),
        };

        try {
          localStorage.setItem(GPS_LOC_STORAGE_KEY, JSON.stringify(baseLoc));
        } catch {
          // ignore
        }
        updateGpsState({ mode: 'gps', status: 'active', location: baseLoc });

        const place = await reverseGeocodePlace(lat, lon, inBd, nearestDistrict);
        const enrichedLoc: LiveGpsLocation = {
          ...baseLoc,
          placeNameEn: place.en,
          placeNameBn: place.bn,
        };
        try {
          localStorage.setItem(GPS_LOC_STORAGE_KEY, JSON.stringify(enrichedLoc));
        } catch {
          // ignore
        }
        updateGpsState({ mode: 'gps', status: 'active', location: enrichedLoc });
        resolve(enrichedLoc);
      },
      (err) => {
        const denied = err?.code === 1;
        updateGpsState({ status: denied ? 'denied' : 'unavailable' });
        resolve(null);
      },
      {
        enableHighAccuracy: true,
        timeout: 9000,
        maximumAge: 5 * 60 * 1000,
      }
    );
  }).finally(() => {
    gpsRequestInFlight = null;
  });

  return gpsRequestInFlight;
}

export function useLiveGpsLocation() {
  const [snapshot, setSnapshot] = useState<GpsStateSnapshot>(gpsState);

  useEffect(() => {
    const listener = (next: GpsStateSnapshot) => setSnapshot(next);
    gpsListeners.add(listener);
    setSnapshot(gpsState);

    if (!hasAttemptedInitialGps && gpsState.mode === 'gps') {
      hasAttemptedInitialGps = true;
      void requestLiveGps(false);
    }

    return () => {
      gpsListeners.delete(listener);
    };
  }, []);

  return {
    gpsMode: snapshot.mode,
    gpsStatus: snapshot.status,
    gpsLocation: snapshot.location,
    isGpsActive: snapshot.mode === 'gps' && Boolean(snapshot.location),
    requestLiveGps,
    setManualDistrictMode,
  };
}

function makeCacheKey(district: string, coord?: DistrictCoord | null): string {
  if (coord && Number.isFinite(coord.lat) && Number.isFinite(coord.lon)) {
    return `gps_${coord.lat.toFixed(2)}_${coord.lon.toFixed(2)}`;
  }
  return district.toLowerCase().trim();
}

function storageKey(cacheKey: string) {
  return `krishi_live_weather_v4_${cacheKey}`;
}

export function getCachedLiveWeather(
  districtName: string,
  customCoord?: DistrictCoord | null
): LiveWeatherPayload | null {
  const effectiveCoord =
    customCoord ?? (gpsState.mode === 'gps' && gpsState.location ? { lat: gpsState.location.lat, lon: gpsState.location.lon } : null);
  const { district } = resolveDistrictAndCoord(districtName);
  const key = makeCacheKey(district, effectiveCoord);

  const mem = memoryCache.get(key);
  if (mem && mem.expiresAt > Date.now()) {
    return mem.payload;
  }

  try {
    const raw = localStorage.getItem(storageKey(key));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.expiresAt > Date.now() && parsed?.payload?.current) {
        memoryCache.set(key, parsed);
        return parsed.payload as LiveWeatherPayload;
      }
    }
  } catch {
    // ignore storage errors
  }

  return null;
}

function saveLiveWeatherCache(cacheKey: string, payload: LiveWeatherPayload) {
  const entry = { expiresAt: Date.now() + CLIENT_CACHE_TTL_MS, payload };
  memoryCache.set(cacheKey, entry);
  try {
    localStorage.setItem(storageKey(cacheKey), JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
}

function isLocalNightNow(coord: DistrictCoord): boolean {
  const offsetMs = isWithinBangladesh(coord.lat, coord.lon)
    ? 6 * 60 * 60 * 1000
    : Math.round(coord.lon / 15) * 60 * 60 * 1000;
  const d = new Date(Date.now() + offsetMs);
  const hour = d.getUTCHours();
  return hour >= 18 || hour < 6;
}

function classifyWmoDirect(code: number, precipProb: number = 0, isNight: boolean = false) {
  if (code >= 95) {
    return { conditionEn: 'Thunderstorm', conditionBn: 'বজ্রবৃষ্টি ও ঝড়ো হাওয়া', iconSrc: '/icons/weather/thunderstorm.svg' };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || precipProb >= 50) {
    return {
      conditionEn: code === 51 || code === 61 || code === 80 ? 'Light Rain' : 'Rain Showers',
      conditionBn: code === 51 || code === 61 || code === 80 ? 'হালকা বৃষ্টি' : 'বৃষ্টিপাত',
      iconSrc: '/icons/weather/rain.svg',
    };
  }
  if (code === 45 || code === 48) {
    return { conditionEn: 'Misty / Foggy', conditionBn: 'কুয়াশাচ্ছন্ন', iconSrc: '/icons/weather/fog.svg' };
  }
  if (code === 3) {
    return { conditionEn: 'Overcast', conditionBn: 'মেঘলা আকাশ', iconSrc: '/icons/weather/cloudy.svg' };
  }
  if (code === 2) {
    return {
      conditionEn: 'Partly Cloudy',
      conditionBn: 'আংশিক মেঘলা',
      iconSrc: isNight ? '/icons/weather/partly-cloudy-night.svg' : '/icons/weather/partly-cloudy.svg',
    };
  }
  if (code === 1) {
    return {
      conditionEn: isNight ? 'Clear Night Sky' : 'Mostly Clear',
      conditionBn: isNight ? 'পরিষ্কার রাতের আকাশ' : 'প্রায় পরিষ্কার আকাশ',
      iconSrc: isNight ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg',
    };
  }
  return {
    conditionEn: isNight ? 'Clear Night Sky' : 'Clear Sky',
    conditionBn: isNight ? 'পরিষ্কার রাতের আকাশ' : 'পরিষ্কার রৌদ্রোজ্জ্বল',
    iconSrc: isNight ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg',
  };
}

async function fetchOpenMeteoBrowserDirect(
  district: string,
  coord: DistrictCoord,
  signal?: AbortSignal
): Promise<LiveWeatherPayload | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${coord.lat}&longitude=${coord.lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
      `&timezone=auto&forecast_days=7`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const cur = json?.current;
    const daily = json?.daily;
    if (!cur || !Array.isArray(daily?.time)) return null;

    const rawCurProb = Array.isArray(daily.precipitation_probability_max) ? Number(daily.precipitation_probability_max[0]) : NaN;
    const curProb = Number.isFinite(rawCurProb) ? rawCurProb : 0;
    const isNight = typeof cur.is_day === 'number' ? cur.is_day === 0 : isLocalNightNow(coord);
    const curCls = classifyWmoDirect(Number(cur.weather_code ?? 0), cur.precipitation > 0 ? 75 : curProb, isNight);
    const curTempExact = Math.round(Number(cur.temperature_2m) * 10) / 10;
    const curTemp = Math.round(curTempExact);
    const curHumidity = Number.isFinite(Number(cur.relative_humidity_2m)) ? Math.round(Number(cur.relative_humidity_2m)) : 65;
    const curWind = Number.isFinite(Number(cur.wind_speed_10m)) ? Math.round(Number(cur.wind_speed_10m)) : 8;
    const curCloud = Number.isFinite(Number(cur.cloud_cover)) ? Math.round(Number(cur.cloud_cover)) : 15;

    const forecast7d: DailyForecastItem[] = daily.time.slice(0, 7).map((dateStr: string, i: number) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dayOfWeekIdx = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      const maxT = Math.round(Number(daily.temperature_2m_max?.[i] ?? curTemp));
      const minT = Math.round(Number(daily.temperature_2m_min?.[i] ?? curTemp));
      const rawRainProb = Number(daily.precipitation_probability_max?.[i]);
      const rainProb = Number.isFinite(rawRainProb) ? Math.round(rawRainProb) : 0;
      const rainMm = Math.round(Number(daily.precipitation_sum?.[i] ?? 0) * 10) / 10;
      const windMax = Math.round(Number(daily.wind_speed_10m_max?.[i] ?? cur.wind_speed_10m ?? 8));
      const rawDayHum = Number(daily.relative_humidity_2m_mean?.[i]);
      const dayHum = Number.isFinite(rawDayHum) ? Math.round(rawDayHum) : curHumidity;
      const cls = classifyWmoDirect(Number(daily.weather_code?.[i] ?? 0), rainProb);
      return {
        date: dateStr,
        dayOfWeekIdx,
        tempMax: maxT,
        tempMin: minT,
        temp: i === 0 ? curTemp : maxT,
        rainChance: rainProb,
        rainMm,
        windSpeed: windMax,
        humidity: dayHum,
        conditionEn: cls.conditionEn,
        conditionBn: cls.conditionBn,
        iconSrc: cls.iconSrc,
      };
    });

    return {
      success: true,
      source: 'open_meteo_live',
      provider: 'Open-Meteo Live Weather API',
      district,
      coordinates: coord,
      observedAt: cur.time || new Date().toISOString(),
      current: {
        temp: curTemp,
        tempExact: curTempExact,
        feelsLike: typeof cur.apparent_temperature === 'number' ? Math.round(cur.apparent_temperature) : undefined,
        humidity: curHumidity,
        windSpeed: curWind,
        rainChance: Math.round(Number(cur.precipitation > 0 ? Math.max(70, curProb) : curProb)),
        cloudCover: curCloud,
        conditionEn: curCls.conditionEn,
        conditionBn: curCls.conditionBn,
        iconSrc: curCls.iconSrc,
      },
      forecast7d,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function fetchLiveWeather(
  districtName: string,
  signal?: AbortSignal,
  customCoord?: DistrictCoord | null
): Promise<LiveWeatherPayload | null> {
  const { district, coord: districtCoord } = resolveDistrictAndCoord(districtName);
  const coord =
    customCoord && Number.isFinite(customCoord.lat) && Number.isFinite(customCoord.lon)
      ? customCoord
      : districtCoord;
  const hasGps = Boolean(customCoord && Number.isFinite(customCoord.lat) && Number.isFinite(customCoord.lon));
  const key = makeCacheKey(district, hasGps ? coord : null);

  const cached = getCachedLiveWeather(district, hasGps ? coord : null);
  if (cached) return cached;

  const existing = inflightRequests.get(key);
  if (existing) return existing;

  const task = (async () => {
    try {
      const apiUrl = hasGps
        ? `/api/weather?lat=${encodeURIComponent(coord.lat)}&lon=${encodeURIComponent(coord.lon)}&district=${encodeURIComponent(district)}`
        : `/api/weather?district=${encodeURIComponent(district)}`;
      const res = await fetch(apiUrl, { signal });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && json?.current) {
          saveLiveWeatherCache(key, json);
          return json as LiveWeatherPayload;
        }
      }
    } catch {
      // Fall through to browser direct fallback
    }

    if (signal?.aborted) return null;

    const direct = await fetchOpenMeteoBrowserDirect(district, coord, signal);
    if (direct) {
      saveLiveWeatherCache(key, direct);
      return direct;
    }

    return null;
  })().finally(() => {
    inflightRequests.delete(key);
  });

  inflightRequests.set(key, task);
  return task;
}

export function useLiveWeather(
  districtName: string = 'Dhaka',
  customCoordOverride?: DistrictCoord | null
) {
  const { gpsMode, gpsLocation } = useLiveGpsLocation();
  const activeCoord: DistrictCoord | null =
    customCoordOverride !== undefined
      ? customCoordOverride
      : gpsMode === 'gps' && gpsLocation
      ? { lat: gpsLocation.lat, lon: gpsLocation.lon }
      : null;

  const { district } = resolveDistrictAndCoord(districtName);
  const coordKey = activeCoord ? `${activeCoord.lat.toFixed(4)},${activeCoord.lon.toFixed(4)}` : '';

  const [liveWeather, setLiveWeather] = useState<LiveWeatherPayload | null>(() =>
    getCachedLiveWeather(district, activeCoord)
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => !getCachedLiveWeather(district, activeCoord)
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const warm = getCachedLiveWeather(district, activeCoord);
    if (warm) {
      setLiveWeather(warm);
      setIsLoading(false);
    } else {
      setLiveWeather(null);
      setIsLoading(true);
    }

    fetchLiveWeather(district, controller.signal, activeCoord)
      .then((data) => {
        if (active && data) {
          setLiveWeather(data);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [district, coordKey]);

  const fallback = getDistrictWeather(
    activeCoord && gpsLocation?.nearestDistrict ? gpsLocation.nearestDistrict : district
  );
  const current = liveWeather?.current || {
    temp: fallback.temp,
    tempExact: fallback.temp,
    humidity: fallback.humidity,
    windSpeed: fallback.windSpeed,
    rainChance: fallback.rainChance,
    cloudCover: 25,
    conditionEn: fallback.conditionEn,
    conditionBn: fallback.conditionBn,
    iconSrc: fallback.iconSrc,
  };

  return {
    weather: current,
    liveWeather,
    isLive: Boolean(liveWeather),
    isLoading,
    isGpsWeather: Boolean(activeCoord),
  };
}
