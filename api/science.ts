/**
 * Self-contained Vercel Serverless Scientific Engine Proxy (/api/science)
 * Zero relative imports so Node ESM on Vercel never throws ERR_MODULE_NOT_FOUND.
 */

export const config = {
  maxDuration: 30,
};

const SAFE_SEGMENT = /^[a-zA-Z0-9_-]{1,64}$/;

function isSafeIdSegment(val: unknown): val is string {
  return typeof val === 'string' && SAFE_SEGMENT.test(val);
}

function getValidatedBaseUrl(): string | null {
  const raw = (process.env.SCIENTIFIC_ENGINE_URL || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocal)) {
      return raw.replace(/\/+$/, '');
    }
    return null;
  } catch {
    return null;
  }
}

async function proxyScienceRequest(
  req: any,
  res: any,
  targetPath: string,
  allowedMethod: 'GET' | 'POST'
) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== allowedMethod) {
    return res.status(405).json({ error: 'Method Not Allowed', reason: 'method_not_allowed' });
  }

  const baseUrl = getValidatedBaseUrl();
  if (!baseUrl) {
    return res.status(503).json({
      error:
        'Scientific AquaCrop backend URL (SCIENTIFIC_ENGINE_URL) is not configured on this server. Deploy scientific_engine/ on Render and set SCIENTIFIC_ENGINE_URL.',
      reason: 'scientific_engine_not_configured',
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    const init: RequestInit = {
      method: allowedMethod,
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    };

    if (allowedMethod === 'POST') {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: 'Invalid JSON request body', reason: 'invalid_json' });
        }
      }
      init.headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      };
      init.body = JSON.stringify(body || {});
    }

    const upstream = await fetch(`${baseUrl}${targetPath}`, init);
    const contentType = upstream.headers.get('content-type') || '';
    const text = await upstream.text();

    if (contentType.includes('application/json')) {
      try {
        const parsed = JSON.parse(text);
        return res.status(upstream.status).json(parsed);
      } catch {
        // fall through
      }
    }

    return res.status(upstream.status).json({
      error: upstream.ok ? 'Unexpected non-JSON response from scientific backend' : text.slice(0, 300),
      reason: upstream.ok ? 'invalid_upstream_response' : 'upstream_error',
    });
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError';
    return res.status(isAbort ? 504 : 503).json({
      error: isAbort
        ? 'Scientific AquaCrop backend timed out. Render free-tier instances may be waking up—please retry shortly.'
        : 'Unable to reach the scientific AquaCrop backend right now.',
      reason: isAbort ? 'timeout' : 'upstream_unreachable',
    });
  } finally {
    clearTimeout(timer);
  }
}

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
