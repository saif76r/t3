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

import { getLiveWeatherForDistrict } from '../src/services/weatherService';

export const maxDuration = 20;

export default async function handler(req: any, res: any) {
  const rawDistrict =
    (typeof req.query?.district === 'string' && req.query.district) ||
    (req.body && typeof req.body.district === 'string' && req.body.district) ||
    'Dhaka';

  const rawLat = req.query?.lat ?? req.body?.lat;
  const rawLon = req.query?.lon ?? req.body?.lon;
  const parsedLat = typeof rawLat === 'number' ? rawLat : typeof rawLat === 'string' ? parseFloat(rawLat) : NaN;
  const parsedLon = typeof rawLon === 'number' ? rawLon : typeof rawLon === 'string' ? parseFloat(rawLon) : NaN;
  const customCoord =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLon) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLon >= -180 &&
    parsedLon <= 180
      ? { lat: parsedLat, lon: parsedLon }
      : null;

  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');

  try {
    const result = await getLiveWeatherForDistrict(rawDistrict, customCoord);
    if (result) {
      return res.status(200).json(result);
    }
    return res.status(503).json({ success: false, error: 'Live weather feeds temporarily unavailable' });
  } catch (err: any) {
    console.warn(`[KrishiGuide Weather] Live fetch error for ${rawDistrict}:`, err?.message);
    return res.status(503).json({ success: false, error: 'Live weather fetch failed' });
  }
}
