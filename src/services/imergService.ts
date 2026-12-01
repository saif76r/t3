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

import { DistrictCoord, resolveDistrictAndCoord } from './modisService';

export interface ImergDailyPoint {
  date: string; // YYYY-MM-DD
  mm: number;
}

export interface ImergResult {
  success: boolean;
  source: 'nasa_gpm_imerg_live' | 'regional_fallback';
  district: string;
  coordinates: DistrictCoord;
  imerg: {
    rainFall7dMm: number | null;
    latestDailyMm: number | null;
    latestDate: string | null;
    windowStart: string | null;
    windowEnd: string | null;
    dailySeries: ImergDailyPoint[];
    product: string;
    datatypeId: number;
    provider: string;
  };
  fetchedAt: string;
}

const CLIMATESERV_BASE = 'https://climateserv.servirglobal.net/api';
const IMERG_V07_EARLY_1DAY_DATATYPE = 227; // NASA-IMERG-V07-Early 1 Day (0.1 deg)

const districtImergCache = new Map<string, { expiresAt: number; payload: ImergResult }>();
const IMERG_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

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

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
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
    if (!res.ok) {
      throw new Error(`ClimateSERV API HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getLiveImergForDistrict(rawDistrict: string = 'Dhaka'): Promise<ImergResult> {
  const { district, coord } = resolveDistrictAndCoord(rawDistrict);
  const cacheKey = district.toLowerCase();

  const cached = districtImergCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  // Query 12-day trailing window ending yesterday to capture latest 7 valid IMERG days
  const now = new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  const beginDate = new Date(endDate.getTime() - 11 * 24 * 60 * 60 * 1000);

  // Build 0.2° x 0.2° GeoJSON bounding polygon around district center (matches 0.1° IMERG grid)
  const delta = 0.1;
  const minLon = Number((coord.lon - delta).toFixed(4));
  const maxLon = Number((coord.lon + delta).toFixed(4));
  const minLat = Number((coord.lat - delta).toFixed(4));
  const maxLat = Number((coord.lat + delta).toFixed(4));

  const geometry = JSON.stringify({
    type: 'Polygon',
    coordinates: [
      [
        [minLon, minLat],
        [maxLon, minLat],
        [maxLon, maxLat],
        [minLon, maxLat],
        [minLon, minLat],
      ],
    ],
  });

  const submitParams = new URLSearchParams({
    datatype: String(IMERG_V07_EARLY_1DAY_DATATYPE),
    begintime: formatMmDdYyyy(beginDate),
    endtime: formatMmDdYyyy(endDate),
    intervaltype: '0', // Daily
    operationtype: '5', // Average
    isZip_CurrentDataType: 'false',
    geometry,
  });

  try {
    const submitRes = await fetchJsonWithTimeout<string[]>(
      `${CLIMATESERV_BASE}/submitDataRequest/?${submitParams.toString()}`,
      8000
    );

    const jobId = Array.isArray(submitRes) ? submitRes[0] : null;
    if (!jobId) {
      throw new Error('Missing ClimateSERV job ID');
    }

    // Poll until ClimateSERV job completes (usually ~1.5-2.5s)
    let ready = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      await sleep(attempt === 0 ? 1100 : 650);
      const prog = await fetchJsonWithTimeout<number[]>(
        `${CLIMATESERV_BASE}/getDataRequestProgress/?id=${encodeURIComponent(jobId)}`,
        6000
      );
      const pct = Array.isArray(prog) && typeof prog[0] === 'number' ? prog[0] : 0;
      if (pct === -1) {
        throw new Error('ClimateSERV job reported failure');
      }
      if (pct >= 98) {
        ready = true;
        break;
      }
    }

    if (!ready) {
      throw new Error('ClimateSERV job timed out');
    }

    const dataRes = await fetchJsonWithTimeout<{
      data?: Array<{
        year?: number;
        month?: number;
        day?: number;
        date?: string;
        value?: { avg?: number };
        raw_value?: number;
      }>;
    }>(`${CLIMATESERV_BASE}/getDataFromRequest/?id=${encodeURIComponent(jobId)}`, 8000);

    const rows = Array.isArray(dataRes?.data) ? dataRes.data : [];
    const validPoints: ImergDailyPoint[] = rows
      .filter((r) => {
        const v = r?.value?.avg ?? r?.raw_value;
        return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1000;
      })
      .map((r) => {
        const v = (r?.value?.avg ?? r?.raw_value ?? 0) as number;
        return {
          date: toIsoDate(r.date || '', r.year, r.month, r.day),
          mm: Math.round(v * 10) / 10,
        };
      });

    if (validPoints.length === 0) {
      throw new Error('No valid IMERG points returned');
    }

    const last7 = validPoints.slice(-7);
    const rainFall7dMm = Math.round(last7.reduce((sum, p) => sum + p.mm, 0) * 10) / 10;
    const latest = last7[last7.length - 1];

    const payload: ImergResult = {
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

    districtImergCache.set(cacheKey, {
      expiresAt: Date.now() + IMERG_CACHE_TTL_MS,
      payload,
    });

    return payload;
  } catch (err: any) {
    console.warn(`[KrishiGuide IMERG] Fallback for ${district}:`, err?.message);
    return {
      success: true,
      source: 'regional_fallback',
      district,
      coordinates: coord,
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
    };
  }
}
