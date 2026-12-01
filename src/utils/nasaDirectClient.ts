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

import { resolveDistrictAndCoord } from '../services/modisService';

const ORNL_MODIS_BASE = 'https://modis.ornl.gov/rst/api/v1';
const CLIMATESERV_BASE = 'https://climateserv.servirglobal.net/api';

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

async function fetchJsonDirect(url: string, timeoutMs: number, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function fetchPowerSurfaceDirect(districtName: string, signal?: AbortSignal) {
  const { district, coord } = resolveDistrictAndCoord(districtName);
  const now = new Date();
  const start = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;

  const url =
    `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=TS,T2M,GWETTOP` +
    `&community=AG&longitude=${coord.lon}&latitude=${coord.lat}&start=${fmt(start)}&end=${fmt(now)}&format=JSON`;

  const json = await fetchJsonDirect(url, 3800, signal);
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

  const lstStatus =
    surfaceTempC !== null ? classifyLst(surfaceTempC) : { en: 'Regional Baseline', bn: 'আঞ্চলিক মানদণ্ড' };

  return {
    success: true,
    source: 'nasa_power_surface_live' as const,
    district,
    coordinates: coord,
    modis: {
      ndvi: null,
      ndviDate: null,
      ndviModisDate: null,
      ndviProduct: 'MOD13Q1 (250m 16-Day NDVI)',
      ndviStatusEn: 'Regional Baseline',
      ndviStatusBn: 'আঞ্চলিক মানদণ্ড',
      ndviValidPixels: 0,
      lstCelsius: surfaceTempC,
      lstDate: latestDate,
      lstModisDate: null,
      lstProduct: 'NASA POWER GEOS-IT (TS)',
      lstStatusEn: lstStatus.en,
      lstStatusBn: lstStatus.bn,
      lstValidPixels: 0,
      lstSource: surfaceTempC !== null ? ('nasa_power_ts' as const) : null,
      soilWetnessPct,
      soilWetnessDate: latestDate,
      tile: null,
      provider: 'NASA POWER Daily API',
    },
  };
}

export async function fetchModisDirectFromNasa(districtName: string, signal?: AbortSignal) {
  const { district, coord } = resolveDistrictAndCoord(districtName);

  const fetchNdvi = async () => {
    const datesJson = await fetchJsonDirect(
      `${ORNL_MODIS_BASE}/MOD13Q1/dates?latitude=${coord.lat}&longitude=${coord.lon}`,
      3800,
      signal
    );
    const dates = Array.isArray(datesJson?.dates) ? datesJson.dates : [];
    if (dates.length === 0) return null;

    const recent = dates.slice(-2);
    const subJson = await fetchJsonDirect(
      `${ORNL_MODIS_BASE}/MOD13Q1/subset?latitude=${coord.lat}&longitude=${coord.lon}&band=250m_16_days_NDVI&startDate=${recent[0].modis_date}&endDate=${recent[recent.length - 1].modis_date}&kmAboveBelow=1&kmLeftRight=1`,
      4000,
      signal
    );
    if (!subJson) return null;
    const scale = Number(subJson?.scale) || 0.0001;
    const subsets = Array.isArray(subJson?.subset) ? [...subJson.subset].reverse() : [];
    for (const entry of subsets) {
      const valid = (Array.isArray(entry.data) ? entry.data : []).filter(
        (v: any) => typeof v === 'number' && v >= -2000 && v <= 10000
      );
      if (valid.length > 0) {
        const avg = valid.reduce((a: number, b: number) => a + b, 0) / valid.length;
        return {
          ndvi: Math.max(0, Math.min(1, Math.round(avg * scale * 100) / 100)),
          date: entry.calendar_date as string,
          modisDate: entry.modis_date as string,
          tile: (entry.tile as string) || null,
          validPixels: valid.length,
        };
      }
    }
    return null;
  };

  const fetchLst = async () => {
    const datesJson = await fetchJsonDirect(
      `${ORNL_MODIS_BASE}/MOD11A2/dates?latitude=${coord.lat}&longitude=${coord.lon}`,
      3800,
      signal
    );
    const dates = Array.isArray(datesJson?.dates) ? datesJson.dates : [];
    if (dates.length === 0) return null;

    const recent = dates.slice(-3);
    const subJson = await fetchJsonDirect(
      `${ORNL_MODIS_BASE}/MOD11A2/subset?latitude=${coord.lat}&longitude=${coord.lon}&band=LST_Day_1km&startDate=${recent[0].modis_date}&endDate=${recent[recent.length - 1].modis_date}&kmAboveBelow=1&kmLeftRight=1`,
      4000,
      signal
    );
    if (!subJson) return null;
    const scale = Number(subJson?.scale) || 0.02;
    const subsets = Array.isArray(subJson?.subset) ? [...subJson.subset].reverse() : [];
    for (const entry of subsets) {
      const valid = (Array.isArray(entry.data) ? entry.data : []).filter(
        (v: any) => typeof v === 'number' && v > 7500 && v <= 65535
      );
      if (valid.length > 0) {
        const avg = valid.reduce((a: number, b: number) => a + b, 0) / valid.length;
        const celsius = Math.round((avg * scale - 273.15) * 10) / 10;
        if (celsius > -10 && celsius < 60) {
          return {
            lstCelsius: celsius,
            date: entry.calendar_date as string,
            modisDate: entry.modis_date as string,
            tile: (entry.tile as string) || null,
            validPixels: valid.length,
          };
        }
      }
    }
    return null;
  };

  const [ndviSettled, lstSettled] = await Promise.allSettled([fetchNdvi(), fetchLst()]);
  const ndviData = ndviSettled.status === 'fulfilled' ? ndviSettled.value : null;
  const lstData = lstSettled.status === 'fulfilled' ? lstSettled.value : null;
  if (!ndviData && !lstData) return null;

  const ndviStatus = ndviData ? classifyNdvi(ndviData.ndvi) : { en: 'Regional Baseline', bn: 'আঞ্চলিক মানদণ্ড' };
  const lstStatus = lstData ? classifyLst(lstData.lstCelsius) : { en: 'Regional Baseline', bn: 'আঞ্চলিক মানদণ্ড' };

  return {
    success: true,
    source: 'nasa_ornl_modis_live' as const,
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
      lstCelsius: lstData ? lstData.lstCelsius : null,
      lstDate: lstData ? lstData.date : null,
      lstModisDate: lstData ? lstData.modisDate : null,
      lstProduct: 'MOD11A2 (1km 8-Day Day LST)',
      lstStatusEn: lstStatus.en,
      lstStatusBn: lstStatus.bn,
      lstValidPixels: lstData ? lstData.validPixels : 0,
      lstSource: lstData ? ('modis_mod11a2' as const) : null,
      soilWetnessPct: null,
      soilWetnessDate: null,
      tile: ndviData?.tile || lstData?.tile || null,
      provider: 'NASA ORNL DAAC MODIS REST API',
    },
  };
}

export async function fetchImergDirectFromNasa(districtName: string, signal?: AbortSignal) {
  const { district, coord } = resolveDistrictAndCoord(districtName);
  const now = new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  const beginDate = new Date(endDate.getTime() - 11 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}/${d.getUTCFullYear()}`;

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

  const params = new URLSearchParams({
    datatype: '227',
    begintime: fmt(beginDate),
    endtime: fmt(endDate),
    intervaltype: '0',
    operationtype: '5',
    isZip_CurrentDataType: 'false',
    geometry,
  });

  const submitRes = await fetch(`${CLIMATESERV_BASE}/submitDataRequest/?${params.toString()}`, { signal });
  if (!submitRes.ok) return null;
  const jobArr = await submitRes.json();
  const jobId = Array.isArray(jobArr) ? jobArr[0] : null;
  if (!jobId) return null;

  let ready = false;
  for (let i = 0; i < 8; i++) {
    await new Promise((r) => setTimeout(r, i === 0 ? 1000 : 600));
    if (signal?.aborted) return null;
    const progRes = await fetch(`${CLIMATESERV_BASE}/getDataRequestProgress/?id=${encodeURIComponent(jobId)}`, { signal });
    if (!progRes.ok) continue;
    const prog = await progRes.json();
    const pct = Array.isArray(prog) && typeof prog[0] === 'number' ? prog[0] : 0;
    if (pct === -1) return null;
    if (pct >= 98) {
      ready = true;
      break;
    }
  }
  if (!ready) return null;

  const dataRes = await fetch(`${CLIMATESERV_BASE}/getDataFromRequest/?id=${encodeURIComponent(jobId)}`, { signal });
  if (!dataRes.ok) return null;
  const dataJson = await dataRes.json();
  const rows = Array.isArray(dataJson?.data) ? dataJson.data : [];
  const validPoints = rows
    .filter((r: any) => {
      const v = r?.value?.avg ?? r?.raw_value;
      return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1000;
    })
    .map((r: any) => ({
      date:
        r.year && r.month && r.day
          ? `${r.year}-${String(r.month).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`
          : String(r.date || ''),
      mm: Math.round(((r?.value?.avg ?? r?.raw_value ?? 0) as number) * 10) / 10,
    }));

  if (validPoints.length === 0) return null;
  const last7 = validPoints.slice(-7);
  const rainFall7dMm = Math.round(last7.reduce((s: number, p: any) => s + p.mm, 0) * 10) / 10;
  const latest = last7[last7.length - 1];

  return {
    success: true,
    source: 'nasa_gpm_imerg_live' as const,
    district,
    imerg: {
      rainFall7dMm,
      latestDailyMm: latest.mm,
      latestDate: latest.date,
      windowStart: last7[0].date,
      windowEnd: latest.date,
      product: 'GPM IMERG V07 Early (0.1° Daily)',
      provider: 'NASA SERVIR ClimateSERV REST API',
    },
  };
}
