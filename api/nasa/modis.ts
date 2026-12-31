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

export const config = {
  maxDuration: 30,
};

interface DistrictCoord {
  lat: number;
  lon: number;
}

const DISTRICT_COORDINATES: Record<string, DistrictCoord> = {
  bagerhat: { lat: 22.6516, lon: 89.7859 },
  bandarban: { lat: 22.1953, lon: 92.2184 },
  barguna: { lat: 22.1592, lon: 90.1266 },
  barishal: { lat: 22.701, lon: 90.3535 },
  barisal: { lat: 22.701, lon: 90.3535 },
  bhola: { lat: 22.6859, lon: 90.6482 },
  bogura: { lat: 24.8465, lon: 89.3773 },
  bogra: { lat: 24.8465, lon: 89.3773 },
  brahmanbaria: { lat: 23.9571, lon: 91.1119 },
  chandpur: { lat: 23.2333, lon: 90.6713 },
  chapainawabganj: { lat: 24.5965, lon: 88.2775 },
  chattogram: { lat: 22.3569, lon: 91.7832 },
  chittagong: { lat: 22.3569, lon: 91.7832 },
  chuadanga: { lat: 23.6402, lon: 88.8418 },
  "cox's bazar": { lat: 21.4272, lon: 92.0058 },
  'coxs bazar': { lat: 21.4272, lon: 92.0058 },
  coxsbazar: { lat: 21.4272, lon: 92.0058 },
  cumilla: { lat: 23.4607, lon: 91.1809 },
  comilla: { lat: 23.4607, lon: 91.1809 },
  dhaka: { lat: 23.8103, lon: 90.4125 },
  dinajpur: { lat: 25.6217, lon: 88.6355 },
  faridpur: { lat: 23.6071, lon: 89.8429 },
  feni: { lat: 23.0159, lon: 91.3976 },
  gaibandha: { lat: 25.3288, lon: 89.5281 },
  gazipur: { lat: 24.0023, lon: 90.4264 },
  gopalganj: { lat: 23.0051, lon: 89.8266 },
  habiganj: { lat: 24.3749, lon: 91.4155 },
  jamalpur: { lat: 24.9375, lon: 89.9378 },
  jashore: { lat: 23.1664, lon: 89.2081 },
  jessore: { lat: 23.1664, lon: 89.2081 },
  jhalokathi: { lat: 22.6406, lon: 90.1987 },
  jhalokati: { lat: 22.6406, lon: 90.1987 },
  jhenaidah: { lat: 23.5448, lon: 89.1539 },
  joypurhat: { lat: 25.0968, lon: 89.0227 },
  khagrachhari: { lat: 23.1193, lon: 91.9847 },
  khulna: { lat: 22.8456, lon: 89.5403 },
  kishoreganj: { lat: 24.4449, lon: 90.7766 },
  kurigram: { lat: 25.8054, lon: 89.6362 },
  kushtia: { lat: 23.9013, lon: 89.1205 },
  lakshmipur: { lat: 22.9425, lon: 90.8412 },
  lalmonirhat: { lat: 25.9923, lon: 89.2847 },
  madaripur: { lat: 23.1641, lon: 90.1897 },
  magura: { lat: 23.4873, lon: 89.4199 },
  manikganj: { lat: 23.8617, lon: 90.0003 },
  meherpur: { lat: 23.7622, lon: 88.6318 },
  moulvibazar: { lat: 24.4829, lon: 91.7774 },
  munshiganj: { lat: 23.5422, lon: 90.5305 },
  mymensingh: { lat: 24.7471, lon: 90.4203 },
  naogaon: { lat: 24.7936, lon: 88.9318 },
  narail: { lat: 23.1725, lon: 89.5127 },
  narayanganj: { lat: 23.6238, lon: 90.5 },
  narsingdi: { lat: 23.9322, lon: 90.7154 },
  natore: { lat: 24.4206, lon: 89.0003 },
  netrokona: { lat: 24.8709, lon: 90.7279 },
  nilphamari: { lat: 25.9318, lon: 88.856 },
  noakhali: { lat: 22.8696, lon: 91.0994 },
  pabna: { lat: 24.0064, lon: 89.2372 },
  panchagarh: { lat: 26.3411, lon: 88.5542 },
  patuakhali: { lat: 22.3596, lon: 90.3299 },
  pirojpur: { lat: 22.5841, lon: 89.972 },
  rajbari: { lat: 23.7574, lon: 89.6445 },
  rajshahi: { lat: 24.3745, lon: 88.6042 },
  rangamati: { lat: 22.7324, lon: 92.2985 },
  rangpur: { lat: 25.7439, lon: 89.2752 },
  satkhira: { lat: 22.7185, lon: 89.0705 },
  shariatpur: { lat: 23.2423, lon: 90.4348 },
  sherpur: { lat: 25.0205, lon: 90.0153 },
  sirajganj: { lat: 24.4534, lon: 89.7007 },
  sunamganj: { lat: 25.0658, lon: 91.395 },
  sylhet: { lat: 24.8949, lon: 91.8687 },
  tangail: { lat: 24.2513, lon: 89.9167 },
  thakurgaon: { lat: 26.0337, lon: 88.4617 },
};

const CANONICAL_DISTRICT_MAP: Record<string, string> = {
  jessore: 'Jashore',
  comilla: 'Cumilla',
  chittagong: 'Chattogram',
  bogra: 'Bogura',
  barisal: 'Barishal',
  coxsbazar: "Cox's Bazar",
  "cox's bazar": "Cox's Bazar",
  'coxs bazar': "Cox's Bazar",
  jhalokati: 'Jhalokathi',
};

const ORNL_MODIS_BASE = 'https://modis.ornl.gov/rst/api/v1';
const datesCache = new Map<string, { expiresAt: number; dates: Array<{ modis_date: string; calendar_date: string }> }>();
const districtModisCache = new Map<string, { expiresAt: number; payload: any }>();

function resolveDistrictAndCoord(rawDistrict: string = 'Dhaka') {
  const cleaned = (rawDistrict || 'Dhaka').trim();
  const key = cleaned.toLowerCase();
  const canonical = CANONICAL_DISTRICT_MAP[key] || cleaned;
  const coord =
    DISTRICT_COORDINATES[key] ||
    DISTRICT_COORDINATES[canonical.toLowerCase()] ||
    DISTRICT_COORDINATES.dhaka;
  return { district: canonical, coord };
}

function classifyNdvi(ndvi: number) {
  if (ndvi >= 0.65) return { en: 'Dense Healthy Crop', bn: 'ঘন ও সতেজ ফসল' };
  if (ndvi >= 0.45) return { en: 'Moderate Vegetation', bn: 'মাঝারি সবুজ আচ্ছাদন' };
  if (ndvi >= 0.25) return { en: 'Sparse / Early Crop', bn: 'প্রাথমিক বা হালকা ফসল' };
  return { en: 'Bare Soil / Harvested', bn: 'ফসলহীন বা কাটা জমি' };
}

function classifyLst(celsius: number) {
  if (celsius >= 36) return { en: 'High Surface Heat', bn: 'উচ্চ তাপমাত্রা' };
  if (celsius >= 29) return { en: 'Warm Growing', bn: 'উষ্ণ অনুকূল' };
  if (celsius >= 20) return { en: 'Optimal Thermal', bn: 'আদর্শ তাপমাত্রা' };
  return { en: 'Cool Season', bn: 'শীতল অবস্থা' };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4200): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SmartAeroField/1.0 (NASA Space Apps)',
      },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`NASA HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPowerSurfaceTelemetry(coord: DistrictCoord): Promise<{
  surfaceTempC: number | null;
  soilWetnessPct: number | null;
  date: string | null;
} | null> {
  try {
    const now = new Date();
    const start = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
    const fmt = (d: Date) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
    const url =
      `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=TS,T2M,GWETTOP` +
      `&community=AG&longitude=${coord.lon}&latitude=${coord.lat}&start=${fmt(start)}&end=${fmt(now)}&format=JSON`;
    const json = await fetchJsonWithTimeout<any>(url, 3200);
    const params = json?.properties?.parameter;
    if (!params) return null;

    const tsMap: Record<string, number> = params.TS || params.T2M || {};
    const gwetMap: Record<string, number> = params.GWETTOP || {};
    const keys = Object.keys(tsMap).sort().reverse();

    let surfaceTempC: number | null = null;
    let latestDate: string | null = null;
    for (const k of keys) {
      const val = tsMap[k];
      if (typeof val === 'number' && val > -20 && val < 65) {
        surfaceTempC = Math.round(val * 10) / 10;
        latestDate = `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`;
        break;
      }
    }

    let soilWetnessPct: number | null = null;
    for (const k of keys) {
      const val = gwetMap[k];
      if (typeof val === 'number' && val >= 0 && val <= 1) {
        soilWetnessPct = Math.round(val * 100);
        break;
      }
    }

    if (surfaceTempC === null && soilWetnessPct === null) return null;
    return { surfaceTempC, soilWetnessPct, date: latestDate };
  } catch {
    return null;
  }
}

async function getProductDates(product: 'MOD13Q1' | 'MOD11A2', coord: DistrictCoord) {
  const gridKey = `${product}:${coord.lat.toFixed(1)},${coord.lon.toFixed(1)}`;
  const cached = datesCache.get(gridKey);
  if (cached && cached.expiresAt > Date.now()) return cached.dates;

  const url = `${ORNL_MODIS_BASE}/${product}/dates?latitude=${coord.lat}&longitude=${coord.lon}`;
  const data = await fetchJsonWithTimeout<{ dates?: Array<{ modis_date: string; calendar_date: string }> }>(url, 3600);
  const dates = Array.isArray(data?.dates) ? data.dates : [];
  if (dates.length > 0) {
    datesCache.set(gridKey, { expiresAt: Date.now() + 6 * 60 * 60 * 1000, dates });
  }
  return dates;
}

async function fetchLatestNdvi(coord: DistrictCoord) {
  const dates = await getProductDates('MOD13Q1', coord);
  if (dates.length === 0) return null;

  const recentDates = dates.slice(-2);
  const url =
    `${ORNL_MODIS_BASE}/MOD13Q1/subset?latitude=${coord.lat}&longitude=${coord.lon}` +
    `&band=250m_16_days_NDVI&startDate=${recentDates[0].modis_date}&endDate=${recentDates[recentDates.length - 1].modis_date}&kmAboveBelow=1&kmLeftRight=1`;

  const res = await fetchJsonWithTimeout<any>(url, 3800);
  const scale = Number(res?.scale) || 0.0001;
  const subsets = Array.isArray(res?.subset) ? [...res.subset].reverse() : [];

  for (const entry of subsets) {
    const rawArr = Array.isArray(entry.data) ? entry.data : [];
    const valid = rawArr.filter((v: any) => typeof v === 'number' && v >= -2000 && v <= 10000);
    if (valid.length > 0) {
      const avgRaw = valid.reduce((sum: number, v: number) => sum + v, 0) / valid.length;
      const scaled = Math.max(0, Math.min(1, Math.round(avgRaw * scale * 100) / 100));
      return {
        ndvi: scaled,
        date: entry.calendar_date,
        modisDate: entry.modis_date,
        tile: entry.tile || null,
        validPixels: valid.length,
      };
    }
  }
  return null;
}

async function fetchLatestLst(coord: DistrictCoord) {
  const dates = await getProductDates('MOD11A2', coord);
  if (dates.length === 0) return null;

  const recentDates = dates.slice(-3);
  const url =
    `${ORNL_MODIS_BASE}/MOD11A2/subset?latitude=${coord.lat}&longitude=${coord.lon}` +
    `&band=LST_Day_1km&startDate=${recentDates[0].modis_date}&endDate=${recentDates[recentDates.length - 1].modis_date}&kmAboveBelow=1&kmLeftRight=1`;

  const res = await fetchJsonWithTimeout<any>(url, 3800);
  const scale = Number(res?.scale) || 0.02;
  const subsets = Array.isArray(res?.subset) ? [...res.subset].reverse() : [];

  for (const entry of subsets) {
    const rawArr = Array.isArray(entry.data) ? entry.data : [];
    const valid = rawArr.filter((v: any) => typeof v === 'number' && v > 7500 && v <= 65535);
    if (valid.length > 0) {
      const avgRaw = valid.reduce((sum: number, v: number) => sum + v, 0) / valid.length;
      const celsius = Math.round((avgRaw * scale - 273.15) * 10) / 10;
      if (celsius > -10 && celsius < 60) {
        return {
          lstCelsius: celsius,
          date: entry.calendar_date,
          modisDate: entry.modis_date,
          tile: entry.tile || null,
          validPixels: valid.length,
        };
      }
    }
  }
  return null;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const rawDistrict =
    (typeof req.query?.district === 'string' && req.query.district) ||
    body?.district ||
    'Dhaka';

  const { district, coord } = resolveDistrictAndCoord(rawDistrict);
  const cacheKey = district.toLowerCase();
  const cached = districtModisCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json(cached.payload);
  }

  try {
    const [ndviSettled, lstSettled, powerSettled] = await Promise.allSettled([
      fetchLatestNdvi(coord),
      fetchLatestLst(coord),
      fetchPowerSurfaceTelemetry(coord),
    ]);

    const ndviData = ndviSettled.status === 'fulfilled' ? ndviSettled.value : null;
    const lstData = lstSettled.status === 'fulfilled' ? lstSettled.value : null;
    const powerData = powerSettled.status === 'fulfilled' ? powerSettled.value : null;

    const finalLstCelsius = lstData ? lstData.lstCelsius : powerData?.surfaceTempC ?? null;
    const finalLstDate = lstData ? lstData.date : powerData?.date ?? null;
    const lstSource = lstData
      ? 'modis_mod11a2'
      : powerData?.surfaceTempC !== null && powerData?.surfaceTempC !== undefined
      ? 'nasa_power_ts'
      : null;

    const isModisLive = Boolean(ndviData || lstData);
    const isPowerLive = Boolean(powerData && (powerData.surfaceTempC !== null || powerData.soilWetnessPct !== null));

    const ndviStatus = ndviData ? classifyNdvi(ndviData.ndvi) : { en: 'Regional Baseline', bn: 'আঞ্চলিক মানদণ্ড' };
    const lstStatus =
      finalLstCelsius !== null ? classifyLst(finalLstCelsius) : { en: 'Regional Baseline', bn: 'আঞ্চলিক মানদণ্ড' };

    const payload = {
      success: true,
      source: isModisLive
        ? 'nasa_ornl_modis_live'
        : isPowerLive
        ? 'nasa_power_surface_live'
        : 'regional_fallback',
      district,
      coordinates: coord,
      modis: {
        ndvi: ndviData ? ndviData.ndvi : null,
        ndviDate: ndviData ? ndviData.date : null,
        ndviModisDate: ndviData ? ndviData.modisDate : null,
        ndviProduct: 'MOD13Q1 (250m 16-Day NDVI)',
        ndviStatusEn: ndviStatus.en,
        ndviStatusBn: ndviStatus.bn,
        ndviValidPixels: ndviData ? ndviData.validPixels : 0,
        lstCelsius: finalLstCelsius,
        lstDate: finalLstDate,
        lstModisDate: lstData ? lstData.modisDate : null,
        lstProduct: lstSource === 'nasa_power_ts' ? 'NASA POWER GEOS-IT (TS)' : 'MOD11A2 (1km 8-Day Day LST)',
        lstStatusEn: lstStatus.en,
        lstStatusBn: lstStatus.bn,
        lstValidPixels: lstData ? lstData.validPixels : 0,
        lstSource,
        soilWetnessPct: powerData?.soilWetnessPct ?? null,
        soilWetnessDate: powerData?.date ?? null,
        tile: ndviData?.tile || lstData?.tile || null,
        provider: isModisLive ? 'NASA ORNL DAAC MODIS REST API' : 'NASA POWER Daily API',
      },
      fetchedAt: new Date().toISOString(),
    };

    if (isModisLive) {
      districtModisCache.set(cacheKey, { expiresAt: Date.now() + 60 * 60 * 1000, payload });
    }

    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json(payload);
  } catch (err: any) {
    return res.status(200).json({
      success: true,
      source: 'regional_fallback',
      district,
      message: err?.message || 'MODIS upstream temporarily unavailable',
      modis: {
        ndvi: null,
        ndviDate: null,
        ndviModisDate: null,
        ndviProduct: 'MOD13Q1 (250m 16-Day NDVI)',
        ndviStatusEn: 'Regional Baseline',
        ndviStatusBn: 'আঞ্চলিক মানদণ্ড',
        ndviValidPixels: 0,
        lstCelsius: null,
        lstDate: null,
        lstModisDate: null,
        lstProduct: 'MOD11A2 (1km 8-Day Day LST)',
        lstStatusEn: 'Regional Baseline',
        lstStatusBn: 'আঞ্চলিক মানদণ্ড',
        lstValidPixels: 0,
        lstSource: null,
        soilWetnessPct: null,
        soilWetnessDate: null,
        tile: null,
        provider: 'NASA ORNL DAAC MODIS REST API',
      },
      fetchedAt: new Date().toISOString(),
    });
  }
}
