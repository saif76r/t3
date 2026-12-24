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

import { resolveDistrictAndCoord, findNearestDistrict, isWithinBangladesh, DistrictCoord } from './modisService';

export interface DailyForecastItem {
  date: string; // YYYY-MM-DD (Asia/Dhaka)
  dayOfWeekIdx: number; // 0 = Sun .. 6 = Sat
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

export interface LiveWeatherResult {
  success: boolean;
  source: 'met_norway_live' | 'open_meteo_live' | 'nasa_power_live';
  provider: string;
  district: string;
  coordinates: DistrictCoord;
  observedAt: string;
  current: {
    temp: number;
    tempExact: number;
    feelsLike?: number;
    humidity: number;
    windSpeed: number; // km/h
    rainChance: number; // %
    cloudCover: number; // %
    conditionEn: string;
    conditionBn: string;
    iconSrc: string;
  };
  forecast7d: DailyForecastItem[];
  fetchedAt: string;
}

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const weatherCache = new Map<string, { expiresAt: number; payload: LiveWeatherResult }>();

function getOffsetMsForCoord(coord: DistrictCoord): number {
  if (isWithinBangladesh(coord.lat, coord.lon)) {
    return DHAKA_OFFSET_MS;
  }
  return Math.round(coord.lon / 15) * 60 * 60 * 1000;
}

function getLocalParts(utcMs: number, offsetMs: number = DHAKA_OFFSET_MS) {
  const d = new Date(utcMs + offsetMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return {
    dateKey: `${year}-${month}-${day}`,
    dayOfWeekIdx: d.getUTCDay(),
    hour: d.getUTCHours(),
  };
}

function isLocalNightNow(offsetMs: number = DHAKA_OFFSET_MS): boolean {
  const hour = getLocalParts(Date.now(), offsetMs).hour;
  return hour >= 18 || hour < 6;
}

function classifyMetSymbol(
  symbolCode: string = '',
  cloudPct: number = 25,
  precipMm: number = 0,
  isNight: boolean = false
): {
  conditionEn: string;
  conditionBn: string;
  iconSrc: string;
  rainChance: number;
} {
  const s = symbolCode.toLowerCase();
  const night = isNight || s.includes('night');

  if (s.includes('thunder') || s.includes('heavyrain')) {
    return {
      conditionEn: 'Heavy Rain / Storm',
      conditionBn: 'ভারী বৃষ্টি ও ঝড়ো হাওয়া',
      iconSrc: '/icons/weather/thunderstorm.svg',
      rainChance: 85,
    };
  }
  if (s.includes('rain') || s.includes('sleet') || precipMm >= 1.0) {
    const isLight = s.includes('light') || precipMm < 2.5;
    return {
      conditionEn: isLight ? 'Light Rain' : 'Rain Showers',
      conditionBn: isLight ? 'হালকা বৃষ্টি' : 'বৃষ্টিপাত',
      iconSrc: '/icons/weather/rain.svg',
      rainChance: isLight ? 55 : 75,
    };
  }
  const dryRainChance = precipMm >= 0.2 ? 35 : 0;
  if (s.includes('fog')) {
    return {
      conditionEn: 'Misty / Foggy',
      conditionBn: 'কুয়াশাচ্ছন্ন',
      iconSrc: '/icons/weather/fog.svg',
      rainChance: dryRainChance,
    };
  }
  if (s.includes('cloudy') && !s.includes('partly')) {
    return {
      conditionEn: 'Cloudy Sky',
      conditionBn: 'মেঘলা আকাশ',
      iconSrc: '/icons/weather/cloudy.svg',
      rainChance: dryRainChance,
    };
  }
  if (s.includes('partlycloudy') || cloudPct >= 30) {
    return {
      conditionEn: 'Partly Cloudy',
      conditionBn: 'আংশিক মেঘলা',
      iconSrc: night ? '/icons/weather/partly-cloudy-night.svg' : '/icons/weather/partly-cloudy.svg',
      rainChance: dryRainChance,
    };
  }
  if (s.includes('fair') || cloudPct >= 12) {
    return {
      conditionEn: night ? 'Clear Night Sky' : 'Mostly Clear',
      conditionBn: night ? 'পরিষ্কার রাতের আকাশ' : 'প্রায় পরিষ্কার আকাশ',
      iconSrc: night ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg',
      rainChance: dryRainChance,
    };
  }
  return {
    conditionEn: night ? 'Clear Night Sky' : 'Clear Sky',
    conditionBn: night ? 'পরিষ্কার রাতের আকাশ' : 'পরিষ্কার রৌদ্রোজ্জ্বল',
    iconSrc: night ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg',
    rainChance: dryRainChance,
  };
}

function classifyWmoCode(
  code: number,
  precipProb: number = 0,
  isNight: boolean = false
): {
  conditionEn: string;
  conditionBn: string;
  iconSrc: string;
} {
  if (code >= 95) {
    return {
      conditionEn: 'Thunderstorm',
      conditionBn: 'বজ্রবৃষ্টি ও ঝড়ো হাওয়া',
      iconSrc: '/icons/weather/thunderstorm.svg',
    };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || precipProb >= 50) {
    return {
      conditionEn: code === 51 || code === 61 || code === 80 ? 'Light Rain' : 'Rain Showers',
      conditionBn: code === 51 || code === 61 || code === 80 ? 'হালকা বৃষ্টি' : 'বৃষ্টিপাত',
      iconSrc: '/icons/weather/rain.svg',
    };
  }
  if (code === 45 || code === 48) {
    return {
      conditionEn: 'Misty / Foggy',
      conditionBn: 'কুয়াশাচ্ছন্ন',
      iconSrc: '/icons/weather/fog.svg',
    };
  }
  if (code === 3) {
    return {
      conditionEn: 'Overcast',
      conditionBn: 'মেঘলা আকাশ',
      iconSrc: '/icons/weather/cloudy.svg',
    };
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

async function fetchJson(url: string, timeoutMs: number, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromMetNorway(district: string, coord: DistrictCoord): Promise<LiveWeatherResult | null> {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${coord.lat.toFixed(4)}&lon=${coord.lon.toFixed(4)}`;
  const json = await fetchJson(url, 4500, {
    'User-Agent': 'SmartAeroField/1.0 https://smart-aero-field.vercel.app',
  });
  const ts = Array.isArray(json?.properties?.timeseries) ? json.properties.timeseries : [];
  if (ts.length === 0) return null;

  const nowMs = Date.now();
  let currentEntry = ts[0];
  let minDiff = Infinity;
  for (const entry of ts.slice(0, 8)) {
    const tMs = Date.parse(entry.time);
    const diff = Math.abs(tMs - nowMs);
    if (diff < minDiff) {
      minDiff = diff;
      currentEntry = entry;
    }
  }

  const inst = currentEntry?.data?.instant?.details || {};
  const next1 = currentEntry?.data?.next_1_hours;
  const next6 = currentEntry?.data?.next_6_hours;
  const next12 = currentEntry?.data?.next_12_hours;
  const curSymbol =
    next1?.summary?.symbol_code ||
    next6?.summary?.symbol_code ||
    next12?.summary?.symbol_code ||
    '';
  const curPrecip =
    typeof next1?.details?.precipitation_amount === 'number'
      ? next1.details.precipitation_amount
      : typeof next6?.details?.precipitation_amount === 'number'
      ? next6.details.precipitation_amount / 6
      : 0;
  const offsetMs = getOffsetMsForCoord(coord);
  const curCloud = typeof inst.cloud_area_fraction === 'number' ? inst.cloud_area_fraction : 15;
  const curClass = classifyMetSymbol(curSymbol, curCloud, curPrecip, isLocalNightNow(offsetMs));

  const todayKey = getLocalParts(nowMs, offsetMs).dateKey;

  interface DayBucket {
    date: string;
    dayOfWeekIdx: number;
    temps: number[];
    humidities: number[];
    windsMs: number[];
    clouds: number[];
    hourlyRainMm: number;
    sixHourRainMm: number;
    hasHourly: boolean;
    daytimeSymbols: string[];
    allSymbols: string[];
  }

  const buckets = new Map<string, DayBucket>();

  for (const entry of ts) {
    const tMs = Date.parse(entry.time);
    if (!Number.isFinite(tMs)) continue;
    const { dateKey, dayOfWeekIdx, hour } = getLocalParts(tMs, offsetMs);
    if (dateKey < todayKey) continue;

    let b = buckets.get(dateKey);
    if (!b) {
      if (buckets.size >= 7) continue;
      b = {
        date: dateKey,
        dayOfWeekIdx,
        temps: [],
        humidities: [],
        windsMs: [],
        clouds: [],
        hourlyRainMm: 0,
        sixHourRainMm: 0,
        hasHourly: false,
        daytimeSymbols: [],
        allSymbols: [],
      };
      buckets.set(dateKey, b);
    }

    const d = entry?.data?.instant?.details || {};
    if (typeof d.air_temperature === 'number') b.temps.push(d.air_temperature);
    if (typeof d.relative_humidity === 'number') b.humidities.push(d.relative_humidity);
    if (typeof d.wind_speed === 'number') b.windsMs.push(d.wind_speed);
    if (typeof d.cloud_area_fraction === 'number') b.clouds.push(d.cloud_area_fraction);

    const n1 = entry?.data?.next_1_hours;
    const n6 = entry?.data?.next_6_hours;
    const n12 = entry?.data?.next_12_hours;
    const sym = n6?.summary?.symbol_code || n1?.summary?.symbol_code || n12?.summary?.symbol_code || '';
    if (sym) {
      b.allSymbols.push(sym);
      if (hour >= 8 && hour <= 18) {
        b.daytimeSymbols.push(sym);
      }
    }

    if (typeof n1?.details?.precipitation_amount === 'number') {
      b.hasHourly = true;
      b.hourlyRainMm += n1.details.precipitation_amount;
    } else if (typeof n6?.details?.precipitation_amount === 'number') {
      b.sixHourRainMm += n6.details.precipitation_amount;
    }
  }

  const curTempExact = Math.round((Number(inst.air_temperature) || 26) * 10) / 10;
  const curTemp = Math.round(curTempExact);

  const forecast7d: DailyForecastItem[] = Array.from(buckets.values())
    .slice(0, 7)
    .map((b, idx) => {
      const tempMax = b.temps.length > 0 ? Math.round(Math.max(...b.temps)) : curTemp;
      const tempMin = b.temps.length > 0 ? Math.round(Math.min(...b.temps)) : curTemp;
      const rainMm = Math.round((b.hasHourly ? b.hourlyRainMm : b.sixHourRainMm) * 10) / 10;
      const avgCloud = b.clouds.length > 0 ? b.clouds.reduce((s, c) => s + c, 0) / b.clouds.length : 20;
      const avgHum =
        b.humidities.length > 0
          ? Math.round(b.humidities.reduce((s, h) => s + h, 0) / b.humidities.length)
          : 65;
      const avgWind =
        b.windsMs.length > 0
          ? Math.round((b.windsMs.reduce((s, w) => s + w, 0) / b.windsMs.length) * 3.6)
          : 8;

      const symPool = b.daytimeSymbols.length > 0 ? b.daytimeSymbols : b.allSymbols;
      // Pick the most prominent rain symbol if significant rainfall expected, else midday symbol
      const rainSym = rainMm >= 1.0 ? symPool.find((s) => s.includes('rain') || s.includes('thunder')) : undefined;
      const chosenSym = rainSym || symPool[Math.floor(symPool.length / 2)] || symPool[0] || '';
      const cls = classifyMetSymbol(chosenSym, avgCloud, rainMm);

      return {
        date: b.date,
        dayOfWeekIdx: b.dayOfWeekIdx,
        tempMax,
        tempMin,
        temp: idx === 0 ? curTemp : tempMax,
        rainChance: cls.rainChance,
        rainMm,
        windSpeed: avgWind,
        humidity: avgHum,
        conditionEn: cls.conditionEn,
        conditionBn: cls.conditionBn,
        iconSrc: cls.iconSrc,
      };
    });

  return {
    success: true,
    source: 'met_norway_live',
    provider: 'MET Norway Locationforecast 2.0 (ECMWF)',
    district,
    coordinates: coord,
    observedAt: currentEntry?.time || new Date().toISOString(),
    current: {
      temp: curTemp,
      tempExact: curTempExact,
      humidity: Number.isFinite(Number(inst.relative_humidity)) ? Math.round(Number(inst.relative_humidity)) : 65,
      windSpeed: Math.round((Number(inst.wind_speed) || 0) * 3.6),
      rainChance: curClass.rainChance,
      cloudCover: Math.round(curCloud),
      conditionEn: curClass.conditionEn,
      conditionBn: curClass.conditionBn,
      iconSrc: curClass.iconSrc,
    },
    forecast7d,
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchFromOpenMeteo(district: string, coord: DistrictCoord): Promise<LiveWeatherResult | null> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${coord.lat}&longitude=${coord.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=auto&forecast_days=7`;

  const json = await fetchJson(url, 3500);
  const cur = json?.current;
  const daily = json?.daily;
  if (!cur || !Array.isArray(daily?.time)) return null;

  const rawCurProb = Array.isArray(daily.precipitation_probability_max) ? Number(daily.precipitation_probability_max[0]) : NaN;
  const curProb = Number.isFinite(rawCurProb) ? rawCurProb : 0;
  const isNight = typeof cur.is_day === 'number' ? cur.is_day === 0 : isLocalNightNow(getOffsetMsForCoord(coord));
  const curCls = classifyWmoCode(Number(cur.weather_code ?? 0), cur.precipitation > 0 ? 75 : curProb, isNight);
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
    const wmo = Number(daily.weather_code?.[i] ?? 0);
    const cls = classifyWmoCode(wmo, rainProb);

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
}

async function fetchFromNasaPower(district: string, coord: DistrictCoord): Promise<LiveWeatherResult | null> {
  const now = new Date();
  const start = new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;

  const url =
    `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,T2M_MAX,T2M_MIN,RH2M,WS10M,PRECTOTCORR` +
    `&community=AG&longitude=${coord.lon}&latitude=${coord.lat}&start=${fmt(start)}&end=${fmt(now)}&format=JSON`;

  const json = await fetchJson(url, 4000);
  const params = json?.properties?.parameter;
  if (!params?.T2M) return null;

  const keys = Object.keys(params.T2M).sort().reverse();
  let latestKey: string | null = null;
  for (const k of keys) {
    if (typeof params.T2M[k] === 'number' && params.T2M[k] > -20) {
      latestKey = k;
      break;
    }
  }
  if (!latestKey) return null;

  const t2m = Math.round(Number(params.T2M[latestKey]) * 10) / 10;
  const hum = Math.round(Number(params.RH2M?.[latestKey]) || 68);
  const windKmh = Math.round((Number(params.WS10M?.[latestKey]) || 2) * 3.6);
  const rainMm = Math.max(0, Number(params.PRECTOTCORR?.[latestKey]) || 0);
  const isRain = rainMm >= 2;
  const tempRound = Math.round(t2m);

  const offsetMs = getOffsetMsForCoord(coord);
  const forecast7d: DailyForecastItem[] = Array.from({ length: 7 }, (_, i) => {
    const targetMs = Date.now() + i * 24 * 60 * 60 * 1000;
    const { dateKey, dayOfWeekIdx } = getLocalParts(targetMs, offsetMs);
    return {
      date: dateKey,
      dayOfWeekIdx,
      tempMax: Math.round(Number(params.T2M_MAX?.[latestKey!]) || tempRound + 2),
      tempMin: Math.round(Number(params.T2M_MIN?.[latestKey!]) || tempRound - 4),
      temp: tempRound,
      rainChance: isRain ? 60 : 15,
      rainMm: Math.round(rainMm * 10) / 10,
      windSpeed: windKmh,
      humidity: hum,
      conditionEn: isRain ? 'Light Rain' : 'Clear / Mild',
      conditionBn: isRain ? 'হালকা বৃষ্টি' : 'স্বাভাবিক আবহাওয়া',
      iconSrc: isRain ? '/icons/weather/rain.svg' : '/icons/weather/partly-cloudy.svg',
    };
  });

  const night = isLocalNightNow(offsetMs);

  return {
    success: true,
    source: 'nasa_power_live',
    provider: 'NASA POWER Daily Agro-Climatology',
    district,
    coordinates: coord,
    observedAt: `${latestKey.slice(0, 4)}-${latestKey.slice(4, 6)}-${latestKey.slice(6, 8)}`,
    current: {
      temp: tempRound,
      tempExact: t2m,
      humidity: hum,
      windSpeed: windKmh,
      rainChance: isRain ? 60 : 15,
      cloudCover: isRain ? 70 : 20,
      conditionEn: isRain ? 'Light Rain' : night ? 'Clear Night Sky' : 'Clear / Mild',
      conditionBn: isRain ? 'হালকা বৃষ্টি' : night ? 'পরিষ্কার রাতের আকাশ' : 'স্বাভাবিক আবহাওয়া',
      iconSrc: isRain
        ? '/icons/weather/rain.svg'
        : night
        ? '/icons/weather/clear-night.svg'
        : '/icons/weather/partly-cloudy.svg',
    },
    forecast7d,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getLiveWeatherForDistrict(
  rawDistrict: string = 'Dhaka',
  customCoord?: DistrictCoord | null
): Promise<LiveWeatherResult | null> {
  const hasValidCoord =
    customCoord &&
    Number.isFinite(customCoord.lat) &&
    Number.isFinite(customCoord.lon) &&
    customCoord.lat >= -90 &&
    customCoord.lat <= 90 &&
    customCoord.lon >= -180 &&
    customCoord.lon <= 180;

  const resolved = resolveDistrictAndCoord(rawDistrict);
  const coord: DistrictCoord = hasValidCoord
    ? { lat: Number(customCoord!.lat.toFixed(4)), lon: Number(customCoord!.lon.toFixed(4)) }
    : resolved.coord;

  const district =
    hasValidCoord && (!rawDistrict || rawDistrict.toLowerCase() === 'gps' || rawDistrict.toLowerCase() === 'live')
      ? isWithinBangladesh(coord.lat, coord.lon)
        ? findNearestDistrict(coord.lat, coord.lon).district
        : 'Live GPS Location'
      : resolved.district;

  const cacheKey = hasValidCoord
    ? `gps_${coord.lat.toFixed(2)}_${coord.lon.toFixed(2)}`
    : district.toLowerCase();

  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  let result: LiveWeatherResult | null = null;
  try {
    result = await fetchFromOpenMeteo(district, coord);
  } catch {
    result = null;
  }

  if (!result) {
    try {
      result = await fetchFromMetNorway(district, coord);
    } catch {
      result = null;
    }
  }

  if (!result) {
    try {
      result = await fetchFromNasaPower(district, coord);
    } catch {
      result = null;
    }
  }

  if (result) {
    weatherCache.set(cacheKey, {
      expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
      payload: result,
    });
  }

  return result;
}
