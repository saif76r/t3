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

export interface DistrictCoord {
  lat: number;
  lon: number;
}

export interface ModisResult {
  success: boolean;
  source: 'nasa_ornl_modis_live' | 'nasa_power_surface_live' | 'regional_fallback';
  district: string;
  coordinates: DistrictCoord;
  modis: {
    ndvi: number | null;
    ndviDate: string | null;
    ndviModisDate: string | null;
    ndviProduct: string;
    ndviStatusEn: string;
    ndviStatusBn: string;
    ndviValidPixels: number;
    lstCelsius: number | null;
    lstDate: string | null;
    lstModisDate: string | null;
    lstProduct: string;
    lstStatusEn: string;
    lstStatusBn: string;
    lstValidPixels: number;
    lstSource?: 'modis_mod11a2' | 'nasa_power_ts' | null;
    soilWetnessPct?: number | null;
    soilWetnessDate?: string | null;
    tile: string | null;
    provider: string;
  };
  fetchedAt: string;
}

// Official coordinates for all 64 districts of Bangladesh
export const DISTRICT_COORDINATES: Record<string, DistrictCoord> = {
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
  narayanganj: { lat: 23.6238, lon: 90.5000 },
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

interface ModisDateEntry {
  modis_date: string;
  calendar_date: string;
}

const datesCache = new Map<string, { expiresAt: number; dates: ModisDateEntry[] }>();
const districtModisCache = new Map<string, { expiresAt: number; payload: ModisResult }>();

const DATES_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const DISTRICT_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const BENGALI_TO_ENGLISH_DISTRICT: Record<string, string> = {
  'বাগেরহাট': 'Bagerhat',
  'বান্দরবান': 'Bandarban',
  'বরগুনা': 'Barguna',
  'বরিশাল': 'Barishal',
  'ভোলা': 'Bhola',
  'বগুড়া': 'Bogura',
  'বগুড়া': 'Bogura',
  'ব্রাহ্মণবাড়িয়া': 'Brahmanbaria',
  'ব্রাহ্মণবাড়িয়া': 'Brahmanbaria',
  'চাঁদপুর': 'Chandpur',
  'চাঁপাইনবাবগঞ্জ': 'Chapainawabganj',
  'চট্টগ্রাম': 'Chattogram',
  'চুয়াডাঙ্গা': 'Chuadanga',
  'চুয়াডাঙ্গা': 'Chuadanga',
  'কক্সবাজার': "Cox's Bazar",
  'কুমিল্লা': 'Cumilla',
  'ঢাকা': 'Dhaka',
  'দিনাজপুর': 'Dinajpur',
  'ফরিদপুর': 'Faridpur',
  'ফেনী': 'Feni',
  'গাইবান্ধা': 'Gaibandha',
  'গাজীপুর': 'Gazipur',
  'গোপালগঞ্জ': 'Gopalganj',
  'হবিগঞ্জ': 'Habiganj',
  'জামালপুর': 'Jamalpur',
  'যশোর': 'Jashore',
  'ঝালকাঠি': 'Jhalokathi',
  'ঝিনাইদহ': 'Jhenaidah',
  'জয়পুরহাট': 'Joypurhat',
  'জয়পুরহাট': 'Joypurhat',
  'খাগড়াছড়ি': 'Khagrachhari',
  'খাগড়াছড়ি': 'Khagrachhari',
  'খুলনা': 'Khulna',
  'কিশোরগঞ্জ': 'Kishoreganj',
  'কুড়িগ্রাম': 'Kurigram',
  'কুড়িগ্রাম': 'Kurigram',
  'কুষ্টিয়া': 'Kushtia',
  'কুষ্টিয়া': 'Kushtia',
  'লক্ষ্মীপুর': 'Lakshmipur',
  'লালমনিরহাট': 'Lalmonirhat',
  'মাদারীপুর': 'Madaripur',
  'মাগুরা': 'Magura',
  'মানিকগঞ্জ': 'Manikganj',
  'মেহেরপুর': 'Meherpur',
  'মৌলভীবাজার': 'Moulvibazar',
  'মুন্সিগঞ্জ': 'Munshiganj',
  'মুন্সীগঞ্জ': 'Munshiganj',
  'ময়মনসিংহ': 'Mymensingh',
  'ময়মনসিংহ': 'Mymensingh',
  'নওগাঁ': 'Naogaon',
  'নড়াইল': 'Narail',
  'নড়াইল': 'Narail',
  'নারায়ণগঞ্জ': 'Narayanganj',
  'নারায়ণগঞ্জ': 'Narayanganj',
  'নরসিংদী': 'Narsingdi',
  'নাটোর': 'Natore',
  'নেত্রকোণা': 'Netrokona',
  'নেত্রকোনা': 'Netrokona',
  'নীলফামারী': 'Nilphamari',
  'নোয়াখালী': 'Noakhali',
  'নোয়াখালী': 'Noakhali',
  'পাবনা': 'Pabna',
  'পঞ্চগড়': 'Panchagarh',
  'পঞ্চগড়': 'Panchagarh',
  'পটুয়াখালী': 'Patuakhali',
  'পটুয়াখালী': 'Patuakhali',
  'পিরোজপুর': 'Pirojpur',
  'রাজবাড়ী': 'Rajbari',
  'রাজবাড়ী': 'Rajbari',
  'রাজশাহী': 'Rajshahi',
  'রাঙ্গামাটি': 'Rangamati',
  'রাঙামাটি': 'Rangamati',
  'রংপুর': 'Rangpur',
  'সাতক্ষীরা': 'Satkhira',
  'শরীয়তপুর': 'Shariatpur',
  'শরীয়তপুর': 'Shariatpur',
  'শেরপুর': 'Sherpur',
  'সিরাজগঞ্জ': 'Sirajganj',
  'সুনামগঞ্জ': 'Sunamganj',
  'সিলেট': 'Sylhet',
  'টাঙ্গাইল': 'Tangail',
  'ঠাকুরগাঁও': 'Thakurgaon',
};

const CANONICAL_64_DISTRICTS: Record<string, { name: string; coord: DistrictCoord }> = {
  bagerhat: { name: 'Bagerhat', coord: DISTRICT_COORDINATES.bagerhat },
  bandarban: { name: 'Bandarban', coord: DISTRICT_COORDINATES.bandarban },
  barguna: { name: 'Barguna', coord: DISTRICT_COORDINATES.barguna },
  barishal: { name: 'Barishal', coord: DISTRICT_COORDINATES.barishal },
  bhola: { name: 'Bhola', coord: DISTRICT_COORDINATES.bhola },
  bogura: { name: 'Bogura', coord: DISTRICT_COORDINATES.bogura },
  brahmanbaria: { name: 'Brahmanbaria', coord: DISTRICT_COORDINATES.brahmanbaria },
  chandpur: { name: 'Chandpur', coord: DISTRICT_COORDINATES.chandpur },
  chapainawabganj: { name: 'Chapainawabganj', coord: DISTRICT_COORDINATES.chapainawabganj },
  chattogram: { name: 'Chattogram', coord: DISTRICT_COORDINATES.chattogram },
  chuadanga: { name: 'Chuadanga', coord: DISTRICT_COORDINATES.chuadanga },
  "cox's bazar": { name: "Cox's Bazar", coord: DISTRICT_COORDINATES["cox's bazar"] },
  cumilla: { name: 'Cumilla', coord: DISTRICT_COORDINATES.cumilla },
  dhaka: { name: 'Dhaka', coord: DISTRICT_COORDINATES.dhaka },
  dinajpur: { name: 'Dinajpur', coord: DISTRICT_COORDINATES.dinajpur },
  faridpur: { name: 'Faridpur', coord: DISTRICT_COORDINATES.faridpur },
  feni: { name: 'Feni', coord: DISTRICT_COORDINATES.feni },
  gaibandha: { name: 'Gaibandha', coord: DISTRICT_COORDINATES.gaibandha },
  gazipur: { name: 'Gazipur', coord: DISTRICT_COORDINATES.gazipur },
  gopalganj: { name: 'Gopalganj', coord: DISTRICT_COORDINATES.gopalganj },
  habiganj: { name: 'Habiganj', coord: DISTRICT_COORDINATES.habiganj },
  jamalpur: { name: 'Jamalpur', coord: DISTRICT_COORDINATES.jamalpur },
  jashore: { name: 'Jashore', coord: DISTRICT_COORDINATES.jashore },
  jhalokathi: { name: 'Jhalokathi', coord: DISTRICT_COORDINATES.jhalokathi },
  jhenaidah: { name: 'Jhenaidah', coord: DISTRICT_COORDINATES.jhenaidah },
  joypurhat: { name: 'Joypurhat', coord: DISTRICT_COORDINATES.joypurhat },
  khagrachhari: { name: 'Khagrachhari', coord: DISTRICT_COORDINATES.khagrachhari },
  khulna: { name: 'Khulna', coord: DISTRICT_COORDINATES.khulna },
  kishoreganj: { name: 'Kishoreganj', coord: DISTRICT_COORDINATES.kishoreganj },
  kurigram: { name: 'Kurigram', coord: DISTRICT_COORDINATES.kurigram },
  kushtia: { name: 'Kushtia', coord: DISTRICT_COORDINATES.kushtia },
  lakshmipur: { name: 'Lakshmipur', coord: DISTRICT_COORDINATES.lakshmipur },
  lalmonirhat: { name: 'Lalmonirhat', coord: DISTRICT_COORDINATES.lalmonirhat },
  madaripur: { name: 'Madaripur', coord: DISTRICT_COORDINATES.madaripur },
  magura: { name: 'Magura', coord: DISTRICT_COORDINATES.magura },
  manikganj: { name: 'Manikganj', coord: DISTRICT_COORDINATES.manikganj },
  meherpur: { name: 'Meherpur', coord: DISTRICT_COORDINATES.meherpur },
  moulvibazar: { name: 'Moulvibazar', coord: DISTRICT_COORDINATES.moulvibazar },
  munshiganj: { name: 'Munshiganj', coord: DISTRICT_COORDINATES.munshiganj },
  mymensingh: { name: 'Mymensingh', coord: DISTRICT_COORDINATES.mymensingh },
  naogaon: { name: 'Naogaon', coord: DISTRICT_COORDINATES.naogaon },
  narail: { name: 'Narail', coord: DISTRICT_COORDINATES.narail },
  narayanganj: { name: 'Narayanganj', coord: DISTRICT_COORDINATES.narayanganj },
  narsingdi: { name: 'Narsingdi', coord: DISTRICT_COORDINATES.narsingdi },
  natore: { name: 'Natore', coord: DISTRICT_COORDINATES.natore },
  netrokona: { name: 'Netrokona', coord: DISTRICT_COORDINATES.netrokona },
  nilphamari: { name: 'Nilphamari', coord: DISTRICT_COORDINATES.nilphamari },
  noakhali: { name: 'Noakhali', coord: DISTRICT_COORDINATES.noakhali },
  pabna: { name: 'Pabna', coord: DISTRICT_COORDINATES.pabna },
  panchagarh: { name: 'Panchagarh', coord: DISTRICT_COORDINATES.panchagarh },
  patuakhali: { name: 'Patuakhali', coord: DISTRICT_COORDINATES.patuakhali },
  pirojpur: { name: 'Pirojpur', coord: DISTRICT_COORDINATES.pirojpur },
  rajbari: { name: 'Rajbari', coord: DISTRICT_COORDINATES.rajbari },
  rajshahi: { name: 'Rajshahi', coord: DISTRICT_COORDINATES.rajshahi },
  rangamati: { name: 'Rangamati', coord: DISTRICT_COORDINATES.rangamati },
  rangpur: { name: 'Rangpur', coord: DISTRICT_COORDINATES.rangpur },
  satkhira: { name: 'Satkhira', coord: DISTRICT_COORDINATES.satkhira },
  shariatpur: { name: 'Shariatpur', coord: DISTRICT_COORDINATES.shariatpur },
  sherpur: { name: 'Sherpur', coord: DISTRICT_COORDINATES.sherpur },
  sirajganj: { name: 'Sirajganj', coord: DISTRICT_COORDINATES.sirajganj },
  sunamganj: { name: 'Sunamganj', coord: DISTRICT_COORDINATES.sunamganj },
  sylhet: { name: 'Sylhet', coord: DISTRICT_COORDINATES.sylhet },
  tangail: { name: 'Tangail', coord: DISTRICT_COORDINATES.tangail },
  thakurgaon: { name: 'Thakurgaon', coord: DISTRICT_COORDINATES.thakurgaon },
};

export function isWithinBangladesh(lat: number, lon: number): boolean {
  return lat >= 20.4 && lat <= 26.8 && lon >= 87.9 && lon <= 92.8;
}

export function findNearestDistrict(lat: number, lon: number): { district: string; distanceKm: number } {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  let bestDistrict = 'Dhaka';
  let bestKm = Infinity;

  for (const entry of Object.values(CANONICAL_64_DISTRICTS)) {
    const dLat = toRad(entry.coord.lat - lat);
    const dLon = toRad(entry.coord.lon - lon);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat)) * Math.cos(toRad(entry.coord.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (km < bestKm) {
      bestKm = km;
      bestDistrict = entry.name;
    }
  }
  return { district: bestDistrict, distanceKm: Math.round(bestKm * 10) / 10 };
}

export function resolveDistrictAndCoord(rawDistrict: string = 'Dhaka'): {
  district: string;
  coord: DistrictCoord;
} {
  const cleaned = (rawDistrict || 'Dhaka').trim();
  const bnMapped = BENGALI_TO_ENGLISH_DISTRICT[cleaned] || cleaned;
  const key = bnMapped.toLowerCase();
  const canonical = CANONICAL_DISTRICT_MAP[key] || bnMapped;
  const coord =
    DISTRICT_COORDINATES[key] ||
    DISTRICT_COORDINATES[canonical.toLowerCase()] ||
    DISTRICT_COORDINATES.dhaka;
  return { district: canonical, coord };
}

function classifyNdvi(ndvi: number): { en: string; bn: string } {
  if (ndvi >= 0.65) return { en: 'Dense Healthy Crop', bn: 'ঘন ও সতেজ ফসল' };
  if (ndvi >= 0.45) return { en: 'Moderate Vegetation', bn: 'মাঝারি সবুজ আচ্ছাদন' };
  if (ndvi >= 0.25) return { en: 'Sparse / Early Crop', bn: 'প্রাথমিক বা হালকা ফসল' };
  return { en: 'Bare Soil / Harvested', bn: 'ফসলহীন বা কাটা জমি' };
}

function classifyLst(celsius: number): { en: string; bn: string } {
  if (celsius >= 36) return { en: 'High Surface Heat', bn: 'উচ্চ তাপমাত্রা' };
  if (celsius >= 29) return { en: 'Warm Growing', bn: 'উষ্ণ অনুকূল' };
  if (celsius >= 20) return { en: 'Optimal Thermal', bn: 'আদর্শ তাপমাত্রা' };
  return { en: 'Cool Season', bn: 'শীতল অবস্থা' };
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
    if (!res.ok) {
      throw new Error(`NASA API HTTP ${res.status}`);
    }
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
    const json = await fetchJsonWithTimeout<any>(url, 3500);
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

async function getProductDates(product: 'MOD13Q1' | 'MOD11A2', coord: DistrictCoord): Promise<ModisDateEntry[]> {
  // Dates grid aligns across MODIS sinusoidal tiles (cache per ~0.5 deg grid cell)
  const gridKey = `${product}:${coord.lat.toFixed(1)},${coord.lon.toFixed(1)}`;
  const cached = datesCache.get(gridKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.dates;
  }

  const url = `${ORNL_MODIS_BASE}/${product}/dates?latitude=${coord.lat}&longitude=${coord.lon}`;
  const data = await fetchJsonWithTimeout<{ dates?: ModisDateEntry[] }>(url, 4000);
  const dates = Array.isArray(data?.dates) ? data.dates : [];

  if (dates.length > 0) {
    datesCache.set(gridKey, {
      expiresAt: Date.now() + DATES_CACHE_TTL_MS,
      dates,
    });
  }
  return dates;
}

async function fetchLatestNdvi(coord: DistrictCoord): Promise<{
  ndvi: number;
  date: string;
  modisDate: string;
  tile: string | null;
  validPixels: number;
} | null> {
  const dates = await getProductDates('MOD13Q1', coord);
  if (dates.length === 0) return null;

  const recentDates = dates.slice(-3);
  const startDate = recentDates[0].modis_date;
  const endDate = recentDates[recentDates.length - 1].modis_date;

  const url =
    `${ORNL_MODIS_BASE}/MOD13Q1/subset?latitude=${coord.lat}&longitude=${coord.lon}` +
    `&band=250m_16_days_NDVI&startDate=${startDate}&endDate=${endDate}&kmAboveBelow=1&kmLeftRight=1`;

  const res = await fetchJsonWithTimeout<{
    scale?: string | number;
    subset?: Array<{
      modis_date: string;
      calendar_date: string;
      tile?: string;
      data?: number[];
    }>;
  }>(url, 4200);

  const scale = Number(res?.scale) || 0.0001;
  const subsets = Array.isArray(res?.subset) ? [...res.subset].reverse() : [];

  for (const entry of subsets) {
    const rawArr = Array.isArray(entry.data) ? entry.data : [];
    // MOD13Q1 NDVI valid range is -2000..10000 (fill value is -3000)
    const valid = rawArr.filter((v) => typeof v === 'number' && v >= -2000 && v <= 10000);
    if (valid.length > 0) {
      const avgRaw = valid.reduce((sum, v) => sum + v, 0) / valid.length;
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

async function fetchLatestLst(coord: DistrictCoord): Promise<{
  lstCelsius: number;
  date: string;
  modisDate: string;
  tile: string | null;
  validPixels: number;
} | null> {
  const dates = await getProductDates('MOD11A2', coord);
  if (dates.length === 0) return null;

  const recentDates = dates.slice(-4);
  const startDate = recentDates[0].modis_date;
  const endDate = recentDates[recentDates.length - 1].modis_date;

  const url =
    `${ORNL_MODIS_BASE}/MOD11A2/subset?latitude=${coord.lat}&longitude=${coord.lon}` +
    `&band=LST_Day_1km&startDate=${startDate}&endDate=${endDate}&kmAboveBelow=1&kmLeftRight=1`;

  const res = await fetchJsonWithTimeout<{
    scale?: string | number;
    subset?: Array<{
      modis_date: string;
      calendar_date: string;
      tile?: string;
      data?: number[];
    }>;
  }>(url, 4200);

  const scale = Number(res?.scale) || 0.02;
  const subsets = Array.isArray(res?.subset) ? [...res.subset].reverse() : [];

  for (const entry of subsets) {
    const rawArr = Array.isArray(entry.data) ? entry.data : [];
    // MOD11A2 LST_Day_1km fill value is 0; valid scaled Kelvin typically 7500..65535
    const valid = rawArr.filter((v) => typeof v === 'number' && v > 7500 && v <= 65535);
    if (valid.length > 0) {
      const avgRaw = valid.reduce((sum, v) => sum + v, 0) / valid.length;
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

export async function getLiveModisForDistrict(rawDistrict: string = 'Dhaka'): Promise<ModisResult> {
  const { district, coord } = resolveDistrictAndCoord(rawDistrict);
  const cacheKey = district.toLowerCase();

  const cached = districtModisCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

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
  const lstSource: 'modis_mod11a2' | 'nasa_power_ts' | null = lstData
    ? 'modis_mod11a2'
    : powerData?.surfaceTempC !== null && powerData?.surfaceTempC !== undefined
    ? 'nasa_power_ts'
    : null;

  const isModisLive = Boolean(ndviData || lstData);
  const isPowerLive = Boolean(powerData && (powerData.surfaceTempC !== null || powerData.soilWetnessPct !== null));

  const ndviStatus = ndviData ? classifyNdvi(ndviData.ndvi) : { en: 'Regional Baseline', bn: 'আঞ্চলিক মানদণ্ড' };
  const lstStatus =
    finalLstCelsius !== null ? classifyLst(finalLstCelsius) : { en: 'Regional Baseline', bn: 'আঞ্চলিক মানদণ্ড' };

  const payload: ModisResult = {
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
    districtModisCache.set(cacheKey, {
      expiresAt: Date.now() + DISTRICT_CACHE_TTL_MS,
      payload,
    });
  }

  return payload;
}
