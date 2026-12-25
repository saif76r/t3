export const maxDuration = 30;
import { isSafeIdSegment, proxyScienceRequest } from './_proxy.js';

export default async function handler(req: any, res: any) {
  const cropId = req.query?.cropId;
  if (cropId !== undefined) {
    if (!isSafeIdSegment(cropId)) {
      return res.status(400).json({ error: 'Invalid crop id', reason: 'invalid_id' });
    }
    return proxyScienceRequest(req, res, `/api/science/crops/${encodeURIComponent(cropId)}/cultivars`, 'GET');
  }
  return proxyScienceRequest(req, res, '/api/science/crops', 'GET');
}
