export const maxDuration = 30;

import { isSafeIdSegment, proxyScienceRequest } from './_proxy.js';

function extractSubPath(req: any): string {
  const qp = req?.query?.__path;
  if (typeof qp === 'string' && qp.trim()) {
    return qp.trim().replace(/^\/+|\/+$/g, '');
  }
  if (Array.isArray(qp) && qp.length > 0) {
    return qp.join('/').replace(/^\/+|\/+$/g, '');
  }
  const rawUrl = typeof req?.url === 'string' ? req.url : '';
  const pathname = rawUrl.split('?')[0] || '';
  const match = pathname.match(/^\/api\/science\/?(.*)$/);
  return (match?.[1] || '').replace(/^\/+|\/+$/g, '');
}

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  const subPath = extractSubPath(req);
  const segments = subPath ? subPath.split('/').filter(Boolean) : [];

  // GET /api/science/crops
  if (segments.length === 1 && segments[0] === 'crops') {
    return proxyScienceRequest(req, res, '/api/science/crops', 'GET');
  }

  // GET /api/science/crops/:cropId/cultivars
  if (segments.length === 3 && segments[0] === 'crops' && segments[2] === 'cultivars') {
    const cropId = segments[1];
    if (!isSafeIdSegment(cropId)) {
      return res.status(400).json({ error: 'Invalid crop ID', reason: 'invalid_crop_id' });
    }
    return proxyScienceRequest(
      req,
      res,
      `/api/science/crops/${encodeURIComponent(cropId)}/cultivars`,
      'GET'
    );
  }

  // GET /api/science/soil-profiles
  if (segments.length === 1 && segments[0] === 'soil-profiles') {
    return proxyScienceRequest(req, res, '/api/science/soil-profiles', 'GET');
  }

  // POST /api/science/simulate
  if (segments.length === 1 && segments[0] === 'simulate') {
    return proxyScienceRequest(req, res, '/api/science/simulate', 'POST');
  }

  // POST /api/science/scenarios
  if (segments.length === 1 && segments[0] === 'scenarios') {
    return proxyScienceRequest(req, res, '/api/science/scenarios', 'POST');
  }

  // GET /api/science/results/:id
  if (segments.length === 2 && segments[0] === 'results') {
    const id = segments[1];
    if (!isSafeIdSegment(id)) {
      return res.status(400).json({ error: 'Invalid result ID', reason: 'invalid_result_id' });
    }
    return proxyScienceRequest(
      req,
      res,
      `/api/science/results/${encodeURIComponent(id)}`,
      'GET'
    );
  }

  return res.status(404).json({
    error: 'Scientific API endpoint not found',
    reason: 'not_found',
  });
}
