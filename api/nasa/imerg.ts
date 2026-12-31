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

const CLIMATESERV_BASE = 'https://climateserv.servirglobal.net/api';
const IMERG_V07_EARLY_1DAY_DATATYPE = 227;
const districtImergCache = new Map<string, { expiresAt: number; payload: any }>();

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

function formatMmDdYyyy(d: Date): string {
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

function toIsoDate(mmddyyyy: string, year?: number, month?: number, day?: number): string {
  if (year && month && day) {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  const parts = mmddyyyy.split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
  }
  return mmddyyyy;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T> {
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
    if (!res.ok) throw new Error(`ClimateSERV HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
  const cached = districtImergCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json(cached.payload);
  }

  const now = new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  const beginDate = new Date(endDate.getTime() - 11 * 24 * 60 * 60 * 1000);

  const delta = 0.1;
  const geometry = JSON.stringify({
    type: 'Polygon',
    coordinates: [
      [
        [Number((coord.lon - delta).toFixed(4)), Number((coord.lat - delta).toFixed(4))],
        [Number((coord.lon + delta).toFixed(4)), Number((coord.lat - delta).toFixed(4))],
        [Number((coord.lon + delta).toFixed(4)), Number((coord.lat + delta).toFixed(4))],
        [Number((coord.lon - delta).toFixed(4)), Number((coord.lat + delta).toFixed(4))],
        [Number((coord.lon - delta).toFixed(4)), Number((coord.lat - delta).toFixed(4))],
      ],
    ],
  });

  const submitParams = new URLSearchParams({
    datatype: String(IMERG_V07_EARLY_1DAY_DATATYPE),
    begintime: formatMmDdYyyy(beginDate),
    endtime: formatMmDdYyyy(endDate),
    intervaltype: '0',
    operationtype: '5',
    isZip_CurrentDataType: 'false',
    geometry,
  });

  try {
    const submitRes = await fetchJsonWithTimeout<string[]>(
      `${CLIMATESERV_BASE}/submitDataRequest/?${submitParams.toString()}`,
      4500
    );

    const jobId = Array.isArray(submitRes) ? submitRes[0] : null;
    if (!jobId) throw new Error('Missing ClimateSERV job ID');

    let ready = false;
    for (let attempt = 0; attempt < 7; attempt++) {
      await sleep(attempt === 0 ? 900 : 550);
      const prog = await fetchJsonWithTimeout<number[]>(
        `${CLIMATESERV_BASE}/getDataRequestProgress/?id=${encodeURIComponent(jobId)}`,
        3000
      );
      const pct = Array.isArray(prog) && typeof prog[0] === 'number' ? prog[0] : 0;
      if (pct === -1) throw new Error('ClimateSERV job failed');
      if (pct >= 98) {
        ready = true;
        break;
      }
    }

    if (!ready) throw new Error('ClimateSERV job timed out');

    const dataRes = await fetchJsonWithTimeout<any>(
      `${CLIMATESERV_BASE}/getDataFromRequest/?id=${encodeURIComponent(jobId)}`,
      4000
    );

    const rows = Array.isArray(dataRes?.data) ? dataRes.data : [];
    const validPoints = rows
      .filter((r: any) => {
        const v = r?.value?.avg ?? r?.raw_value;
        return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1000;
      })
      .map((r: any) => {
        const v = (r?.value?.avg ?? r?.raw_value ?? 0) as number;
        return {
          date: toIsoDate(r.date || '', r.year, r.month, r.day),
          mm: Math.round(v * 10) / 10,
        };
      });

    if (validPoints.length === 0) throw new Error('No valid IMERG points');

    const last7 = validPoints.slice(-7);
    const rainFall7dMm = Math.round(last7.reduce((sum: number, p: any) => sum + p.mm, 0) * 10) / 10;
    const latest = last7[last7.length - 1];

    const payload = {
      success: true,
      source: 'nasa_gpm_imerg_live',
      district,
      coordinates: coord,
      imerg: {
        rainFall7dMm,
        latestDailyMm: latest.mm,
        latestDate: latest.date,
        windowStart: last7[0].date,
        windowEnd: latest.date,
        dailySeries: last7,
        product: 'GPM IMERG V07 Early (0.1° Daily)',
        datatypeId: IMERG_V07_EARLY_1DAY_DATATYPE,
        provider: 'NASA SERVIR ClimateSERV REST API',
      },
      fetchedAt: new Date().toISOString(),
    };

    districtImergCache.set(cacheKey, { expiresAt: Date.now() + 60 * 60 * 1000, payload });
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json(payload);
  } catch (err: any) {
    return res.status(200).json({
      success: true,
      source: 'regional_fallback',
      district,
      message: err?.message || 'IMERG upstream temporarily unavailable',
      imerg: {
        rainFall7dMm: null,
        latestDailyMm: null,
        latestDate: null,
        windowStart: null,
        windowEnd: null,
        dailySeries: [],
        product: 'GPM IMERG V07 Early (0.1° Daily)',
        datatypeId: IMERG_V07_EARLY_1DAY_DATATYPE,
        provider: 'NASA SERVIR ClimateSERV REST API',
      },
      fetchedAt: new Date().toISOString(),
    });
  }
}
