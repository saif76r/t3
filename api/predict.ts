export const config = {
  maxDuration: 30,
};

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

  const now = new Date();
  const defaultDate = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rawDistrict = typeof body?.district === 'string' && body.district.trim() ? body.district.trim() : 'Dhaka';

  const districtMap: Record<string, string> = {
    jessore: 'Jashore',
    comilla: 'Cumilla',
    chittagong: 'Chattogram',
    bogra: 'Bogura',
    barisal: 'Barishal',
    coxsbazar: "Cox's Bazar",
    "cox's bazar": "Cox's Bazar",
    'coxs bazar': "Cox's Bazar",
  };
  const district = districtMap[rawDistrict.toLowerCase().trim()] || rawDistrict;

  const rawDate = body?.date ? String(body.date).replace(/-/g, '').trim() : '';
  const cleanDate = /^\d{8}$/.test(rawDate) ? rawDate : defaultDate;

  const toNullableNumber = (val: unknown): number | null =>
    typeof val === 'number' && Number.isFinite(val) ? val : null;

  const callModelApi = async (queryDate: string) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch('https://agriii-r5zg.onrender.com/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ district, date: queryDate }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch {
      clearTimeout(timeout);
      return null;
    }
  };

  try {
    const modelData = await callModelApi(cleanDate);

    const risk = typeof modelData?.risk === 'string' && modelData.risk.trim() ? modelData.risk.trim() : null;
    const bestCrop = typeof modelData?.best_crop === 'string' && modelData.best_crop.trim() ? modelData.best_crop.trim() : null;

    if (modelData && risk && bestCrop) {
      const mode: 'actual' | 'climatology' | undefined =
        modelData.mode === 'actual' || modelData.mode === 'climatology' ? modelData.mode : undefined;

      return res.status(200).json({
        success: true,
        source: 'nasa_power_ml_api',
        data: {
          district: typeof modelData.district === 'string' && modelData.district.trim() ? modelData.district : district,
          date: typeof modelData.date === 'string' && modelData.date.trim() ? modelData.date : cleanDate,
          mode,
          risk,
          risk_confidence: toNullableNumber(modelData.risk_confidence),
          best_crop: bestCrop,
          precipitation: toNullableNumber(modelData.precipitation),
          temperature: toNullableNumber(modelData.temperature),
          precip_7d: toNullableNumber(modelData.precip_7d),
          temp_7d_avg: toNullableNumber(modelData.temp_7d_avg),
          years_averaged:
            mode === 'climatology' && typeof modelData.years_averaged === 'string'
              ? modelData.years_averaged
              : undefined,
        },
      });
    }

    throw new Error('NASA POWER ML endpoint unavailable or returned incomplete data');
  } catch {
    const month = parseInt(cleanDate.substring(4, 6), 10) || 6;
    const isMonsoon = month >= 6 && month <= 9;
    const isWinter = month >= 11 || month <= 2;

    const lowerDist = district.toLowerCase();
    let bestCrop = 'Rice (Aman)';
    let risk = 'low';
    let precip = 14.2;
    let temp = 28.5;

    if (lowerDist.includes('rajshahi') || lowerDist.includes('bogura') || lowerDist.includes('pabna')) {
      bestCrop = isWinter ? 'Wheat (BARI Gom-33) / Mustard' : isMonsoon ? 'Maize / Transplanted Aman' : 'Boro Rice / Watermelon';
      temp = isWinter ? 16.5 : 31.2;
      precip = isMonsoon ? 18.4 : 2.1;
    } else if (lowerDist.includes('sylhet') || lowerDist.includes('sunamganj')) {
      bestCrop = isWinter ? 'Boro Rice (Haor Special)' : 'Rice (Aman Rice) / Tea';
      precip = isMonsoon ? 72.5 : 12.0;
      temp = 27.8;
      risk = isMonsoon ? 'high' : 'low';
    } else if (lowerDist.includes('barishal') || lowerDist.includes('cox') || lowerDist.includes('chattogram')) {
      bestCrop = isWinter ? 'Pulse (Khesari) / Sunflower' : 'Jute / Saline-Tolerant Rice';
      precip = isMonsoon ? 58.0 : 8.5;
      temp = 28.2;
    }

    return res.status(200).json({
      success: true,
      source: 'agro_engine_fallback',
      message: 'Regional NASA AEZ profile applied.',
      data: {
        district,
        date: cleanDate,
        mode: 'fallback',
        risk,
        risk_confidence: null,
        best_crop: bestCrop,
        precip_7d: precip,
        temp_7d_avg: temp,
        precipitation: Math.round((precip / 3) * 100) / 100,
        temperature: temp,
      },
    });
  }
}
