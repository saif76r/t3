/**
 * Self-contained Vercel Serverless Weather Endpoint (MET Norway + Open-Meteo + NASA POWER)
 * Zero relative imports so Node ESM on Vercel never throws ERR_MODULE_NOT_FOUND.
 */

export const config = {
  maxDuration: 20,
};

interface DistrictCoord {
  lat: number;
  lon: number;
}

interface DailyForecastItem {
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

interface LiveWeatherResult {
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

const CANONICAL_DISTRICTS: Array<{ name: string; coord: DistrictCoord }> = [
  'bagerhat', 'bandarban', 'barguna', 'barishal', 'bhola', 'bogura', 'brahmanbaria', 'chandpur',
  'chapainawabganj', 'chattogram', 'chuadanga', "cox's bazar", 'cumilla', 'dhaka', 'dinajpur',
  'faridpur', 'feni', 'gaibandha', 'gazipur', 'gopalganj', 'habiganj', 'jamalpur', 'jashore',
  'jhalokathi', 'jhenaidah', 'joypurhat', 'khagrachhari', 'khulna', 'kishoreganj', 'kurigram',
  'kushtia', 'lakshmipur', 'lalmonirhat', 'madaripur', 'magura', 'manikganj', 'meherpur',
  'moulvibazar', 'munshiganj', 'mymensingh', 'naogaon', 'narail', 'narayanganj', 'narsingdi',
  'natore', 'netrokona', 'nilphamari', 'noakhali', 'pabna', 'panchagarh', 'patuakhali',
  'pirojpur', 'rajbari', 'rajshahi', 'rangamati', 'rangpur', 'satkhira', 'shariatpur',
  'sherpur', 'sirajganj', 'sunamganj', 'sylhet', 'tangail', 'thakurgaon',
].map((k) => ({
  name: k === "cox's bazar" ? "Cox's Bazar" : k.charAt(0).toUpperCase() + k.slice(1),
  coord: DISTRICT_COORDINATES[k],
}));

function isWithinBangladesh(lat: number, lon: number): boolean {
  return lat >= 20.4 && lat <= 26.8 && lon >= 87.9 && lon <= 92.8;
}

function findNearestDistrict(lat: number, lon: number): string {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  let bestDistrict = 'Dhaka';
  let bestKm = Infinity;
  for (const entry of CANONICAL_DISTRICTS) {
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
  return bestDistrict;
}

function resolveDistrictAndCoord(rawDistrict: string = 'Dhaka') {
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

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;
const weatherCache = new Map<string, { expiresAt: number; payload: LiveWeatherResult }>();

function getOffsetMsForCoord(coord: DistrictCoord): number {
  if (isWithinBangladesh(coord.lat, coord.lon)) return DHAKA_OFFSET_MS;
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

function classifyMetSymbol(symbolCode = '', cloudPct = 25, precipMm = 0, isNight = false) {
  const s = symbolCode.toLowerCase();
  const night = isNight || s.includes('night');
  if (s.includes('thunder') || s.includes('heavyrain')) {
    return { conditionEn: 'Heavy Rain / Storm', conditionBn: 'ভারী বৃষ্টি ও ঝড়ো হাওয়া', iconSrc: '/icons/weather/thunderstorm.svg', rainChance: 85 };
  }
  if (s.includes('rain') || s.includes('sleet') || precipMm >= 1.0) {
    const isLight = s.includes('light') || precipMm < 2.5;
    return { conditionEn: isLight ? 'Light Rain' : 'Rain Showers', conditionBn: isLight ? 'হালকা বৃষ্টি' : 'বৃষ্টিপাত', iconSrc: '/icons/weather/rain.svg', rainChance: isLight ? 55 : 75 };
  }
  const dryRainChance = precipMm >= 0.2 ? 35 : 0;
  if (s.includes('fog')) {
    return { conditionEn: 'Misty / Foggy', conditionBn: 'কুয়াশাচ্ছন্ন', iconSrc: '/icons/weather/fog.svg', rainChance: dryRainChance };
  }
  if (s.includes('cloudy') && !s.includes('partly')) {
    return { conditionEn: 'Cloudy Sky', conditionBn: 'মেঘলা আকাশ', iconSrc: '/icons/weather/cloudy.svg', rainChance: dryRainChance };
  }
  if (s.includes('partlycloudy') || cloudPct >= 30) {
    return { conditionEn: 'Partly Cloudy', conditionBn: 'আংশিক মেঘলা', iconSrc: night ? '/icons/weather/partly-cloudy-night.svg' : '/icons/weather/partly-cloudy.svg', rainChance: dryRainChance };
  }
  if (s.includes('fair') || cloudPct >= 12) {
    return { conditionEn: night ? 'Clear Night Sky' : 'Mostly Clear', conditionBn: night ? 'পরিষ্কার রাতের আকাশ' : 'প্রায় পরিষ্কার আকাশ', iconSrc: night ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg', rainChance: dryRainChance };
  }
  return { conditionEn: night ? 'Clear Night Sky' : 'Clear Sky', conditionBn: night ? 'পরিষ্কার রাতের আকাশ' : 'পরিষ্কার রৌদ্রোজ্জ্বল', iconSrc: night ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg', rainChance: dryRainChance };
}

function classifyWmoCode(code: number, precipProb = 0, isNight = false) {
  if (code >= 95) return { conditionEn: 'Thunderstorm', conditionBn: 'বজ্রবৃষ্টি ও ঝড়ো হাওয়া', iconSrc: '/icons/weather/thunderstorm.svg' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || precipProb >= 50) {
    return { conditionEn: code === 51 || code === 61 || code === 80 ? 'Light Rain' : 'Rain Showers', conditionBn: code === 51 || code === 61 || code === 80 ? 'হালকা বৃষ্টি' : 'বৃষ্টিপাত', iconSrc: '/icons/weather/rain.svg' };
  }
  if (code === 45 || code === 48) return { conditionEn: 'Misty / Foggy', conditionBn: 'কুয়াশাচ্ছন্ন', iconSrc: '/icons/weather/fog.svg' };
  if (code === 3) return { conditionEn: 'Overcast', conditionBn: 'মেঘলা আকাশ', iconSrc: '/icons/weather/cloudy.svg' };
  if (code === 2) return { conditionEn: 'Partly Cloudy', conditionBn: 'আংশিক মেঘলা', iconSrc: isNight ? '/icons/weather/partly-cloudy-night.svg' : '/icons/weather/partly-cloudy.svg' };
  if (code === 1) return { conditionEn: isNight ? 'Clear Night Sky' : 'Mostly Clear', conditionBn: isNight ? 'পরিষ্কার রাতের আকাশ' : 'প্রায় পরিষ্কার আকাশ', iconSrc: isNight ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg' };
  return { conditionEn: isNight ? 'Clear Night Sky' : 'Clear Sky', conditionBn: isNight ? 'পরিষ্কার রাতের আকাশ' : 'পরিষ্কার রৌদ্রোজ্জ্বল', iconSrc: isNight ? '/icons/weather/clear-night.svg' : '/icons/weather/sunny.svg' };
}

async function fetchJson(url: string, timeoutMs: number, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json', ...headers }, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromMetNorway(district: string, coord: DistrictCoord): Promise<LiveWeatherResult | null> {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${coord.lat.toFixed(4)}&lon=${coord.lon.toFixed(4)}`;
  const json = await fetchJson(url, 4500, { 'User-Agent': 'SmartAeroField/1.0 https://smart-aero-field.vercel.app' });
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
  const curSymbol = next1?.summary?.symbol_code || next6?.summary?.symbol_code || next12?.summary?.symbol_code || '';
  const curPrecip = typeof next1?.details?.precipitation_amount === 'number'
    ? next1.details.precipitation_amount
    : typeof next6?.details?.precipitation_amount === 'number'
    ? next6.details.precipitation_amount / 6
    : 0;
  const offsetMs = getOffsetMsForCoord(coord);
  const curCloud = typeof inst.cloud_area_fraction === 'number' ? inst.cloud_area_fraction : 15;
  const curClass = classifyMetSymbol(curSymbol, curCloud, curPrecip, isLocalNightNow(offsetMs));
  const todayKey = getLocalParts(nowMs, offsetMs).dateKey;

  const buckets = new Map<string, {
    date: string; dayOfWeekIdx: number; temps: number[]; humidities: number[]; windsMs: number[];
    clouds: number[]; hourlyRainMm: number; sixHourRainMm: number; hasHourly: boolean;
    daytimeSymbols: string[]; allSymbols: string[];
  }>();

  for (const entry of ts) {
    const tMs = Date.parse(entry.time);
    if (!Number.isFinite(tMs)) continue;
    const { dateKey, dayOfWeekIdx, hour } = getLocalParts(tMs, offsetMs);
    if (dateKey < todayKey) continue;
    let b = buckets.get(dateKey);
    if (!b) {
      if (buckets.size >= 7) continue;
      b = { date: dateKey, dayOfWeekIdx, temps: [], humidities: [], windsMs: [], clouds: [], hourlyRainMm: 0, sixHourRainMm: 0, hasHourly: false, daytimeSymbols: [], allSymbols: [] };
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
      if (hour >= 8 && hour <= 18) b.daytimeSymbols.push(sym);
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
  const forecast7d: DailyForecastItem[] = Array.from(buckets.values()).slice(0, 7).map((b, idx) => {
    const tempMax = b.temps.length > 0 ? Math.round(Math.max(...b.temps)) : curTemp;
    const tempMin = b.temps.length > 0 ? Math.round(Math.min(...b.temps)) : curTemp;
    const rainMm = Math.round((b.hasHourly ? b.hourlyRainMm : b.sixHourRainMm) * 10) / 10;
    const avgCloud = b.clouds.length > 0 ? b.clouds.reduce((s, c) => s + c, 0) / b.clouds.length : 20;
    const avgHum = b.humidities.length > 0 ? Math.round(b.humidities.reduce((s, h) => s + h, 0) / b.humidities.length) : 65;
    const avgWind = b.windsMs.length > 0 ? Math.round((b.windsMs.reduce((s, w) => s + w, 0) / b.windsMs.length) * 3.6) : 8;
    const symPool = b.daytimeSymbols.length > 0 ? b.daytimeSymbols : b.allSymbols;
    const rainSym = rainMm >= 1.0 ? symPool.find((s) => s.includes('rain') || s.includes('thunder')) : undefined;
    const chosenSym = rainSym || symPool[Math.floor(symPool.length / 2)] || symPool[0] || '';
    const cls = classifyMetSymbol(chosenSym, avgCloud, rainMm);
    return { date: b.date, dayOfWeekIdx: b.dayOfWeekIdx, tempMax, tempMin, temp: idx === 0 ? curTemp : tempMax, rainChance: cls.rainChance, rainMm, windSpeed: avgWind, humidity: avgHum, conditionEn: cls.conditionEn, conditionBn: cls.conditionBn, iconSrc: cls.iconSrc };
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
    return { date: dateStr, dayOfWeekIdx, tempMax: maxT, tempMin: minT, temp: i === 0 ? curTemp : maxT, rainChance: rainProb, rainMm, windSpeed: windMax, humidity: dayHum, conditionEn: cls.conditionEn, conditionBn: cls.conditionBn, iconSrc: cls.iconSrc };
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
  const fmt = (d: Date) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const url =
    `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,T2M_MAX,T2M_MIN,RH2M,WS10M,PRECTOTCORR` +
    `&community=AG&longitude=${coord.lon}&latitude=${coord.lat}&start=${fmt(start)}&end=${fmt(now)}&format=JSON`;
  const json = await fetchJson(url, 4000);
  const params = json?.properties?.parameter;
  if (!params?.T2M) return null;

  const keys = Object.keys(params.T2M).sort().reverse();
  const latestKey = keys.find((k) => typeof params.T2M[k] === 'number' && params.T2M[k] > -20);
  if (!latestKey) return null;

  const t2m = Math.round(Number(params.T2M[latestKey]) * 10) / 10;
  const hum = Math.round(Number(params.RH2M?.[latestKey]) || 68);
  const windKmh = Math.round((Number(params.WS10M?.[latestKey]) || 2) * 3.6);
  const rainMm = Math.max(0, Number(params.PRECTOTCORR?.[latestKey]) || 0);
  const isRain = rainMm >= 2;
  const tempRound = Math.round(t2m);
  const offsetMs = getOffsetMsForCoord(coord);
  const night = isLocalNightNow(offsetMs);

  const forecast7d: DailyForecastItem[] = Array.from({ length: 7 }, (_, i) => {
    const { dateKey, dayOfWeekIdx } = getLocalParts(Date.now() + i * 24 * 60 * 60 * 1000, offsetMs);
    return {
      date: dateKey,
      dayOfWeekIdx,
      tempMax: Math.round(Number(params.T2M_MAX?.[latestKey]) || tempRound + 2),
      tempMin: Math.round(Number(params.T2M_MIN?.[latestKey]) || tempRound - 4),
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
      iconSrc: isRain ? '/icons/weather/rain.svg' : night ? '/icons/weather/clear-night.svg' : '/icons/weather/partly-cloudy.svg',
    },
    forecast7d,
    fetchedAt: new Date().toISOString(),
  };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const rawDistrict =
    (typeof req.query?.district === 'string' && req.query.district) ||
    (req.body && typeof req.body.district === 'string' && req.body.district) ||
    'Dhaka';

  const rawLat = req.query?.lat ?? req.body?.lat;
  const rawLon = req.query?.lon ?? req.body?.lon;
  const parsedLat = typeof rawLat === 'number' ? rawLat : typeof rawLat === 'string' ? parseFloat(rawLat) : NaN;
  const parsedLon = typeof rawLon === 'number' ? rawLon : typeof rawLon === 'string' ? parseFloat(rawLon) : NaN;
  const hasValidCoord =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLon) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLon >= -180 &&
    parsedLon <= 180;

  const resolved = resolveDistrictAndCoord(rawDistrict);
  const coord: DistrictCoord = hasValidCoord
    ? { lat: Number(parsedLat.toFixed(4)), lon: Number(parsedLon.toFixed(4)) }
    : resolved.coord;

  const district =
    hasValidCoord && (!rawDistrict || rawDistrict.toLowerCase() === 'gps' || rawDistrict.toLowerCase() === 'live')
      ? isWithinBangladesh(coord.lat, coord.lon)
        ? findNearestDistrict(coord.lat, coord.lon)
        : 'Live GPS Location'
      : resolved.district;

  const cacheKey = hasValidCoord ? `gps_${coord.lat.toFixed(2)}_${coord.lon.toFixed(2)}` : district.toLowerCase();
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');

  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.status(200).json(cached.payload);
  }

  try {
    let result: LiveWeatherResult | null = null;
    try { result = await fetchFromOpenMeteo(district, coord); } catch { result = null; }
    if (!result) {
      try { result = await fetchFromMetNorway(district, coord); } catch { result = null; }
    }
    if (!result) {
      try { result = await fetchFromNasaPower(district, coord); } catch { result = null; }
    }
    if (result) {
      weatherCache.set(cacheKey, { expiresAt: Date.now() + WEATHER_CACHE_TTL_MS, payload: result });
      return res.status(200).json(result);
    }
    return res.status(503).json({ success: false, error: 'Live weather feeds temporarily unavailable' });
  } catch (err: any) {
    console.warn(`[KrishiGuide Weather] Live fetch error for ${rawDistrict}:`, err?.message);
    return res.status(503).json({ success: false, error: 'Live weather fetch failed' });
  }
}
