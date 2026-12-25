export const maxDuration = 30;
import { isSafeIdSegment, proxyScienceRequest } from './_proxy.js';

export default async function handler(req: any, res: any) {
  const id = req.query?.id;
  if (!isSafeIdSegment(id)) {
    return res.status(400).json({ error: 'Valid simulation result id is required', reason: 'invalid_id' });
  }
  return proxyScienceRequest(req, res, `/api/science/results/${encodeURIComponent(id)}`, 'GET');
}
