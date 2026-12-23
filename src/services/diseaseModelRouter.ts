/**
 * Crop-Specific Disease Detection Model Router
 * Routes leaf/fruit images through primary specialized models + backups + fallbacks:
 * - General/Auto (29 classes): bakhil-aissa/Plant_Disease_Detection_using_YOLOv8 (YOLOv8)
 * - Tomato (10 classes): grudproject/yolo26-tomato-disease (YOLO26m) -> YOLOv8
 * - Rice (6 classes): anhtd20/rice-leaf-diseases (YOLOv8) -> jay6565/Rice_Leaf_Diseases_Prediction (CNN)
 * - Potato: hamzakharmouch/PotatoBlight (YOLO) -> YOLOv8
 * - Mustard & Wheat: kumarS81/mustard-wheat-disease-api (YOLO + Grad-CAM)
 * - Corn: bakhil-aissa/Plant_Disease_Detection_using_YOLOv8 -> Angga23/Corn-Leaf-Disease-EfficientNet-B0
 * - Mango: waleed385/mango-leaf-disease-detection (ConvNeXtV2) -> wirapongc/mango-leaf-diagnosis-v1 (EfficientNet)
 * - Eggplant/Brinjal: raajpakhi123/dr-brinjal-backend (ResNet-50) -> Param028/brinjal_update_api (DenseNet121 + XGBoost)
 * - Banana: hema2525/banana_leaf_disease_detector (CNN)
 * - Chili: asrk06/chilli_disease_detection (EfficientNet-B2)
 * - HF Token YOLOS Backup: nickmuchi/yolos-small-plant-disease-detection
 * - Auto 38-Class Fallback: CZerion/crop_health_monitor (MobileNetV2 PlantVillage)
 */

export interface DiseaseModelCandidate {
  label: string;
  score: number; // percentage 0..100
  box?: {
    xmin: number;
    ymin: number;
    xmax: number;
    ymax: number;
    normalized?: boolean;
  };
}

export interface DiseaseRouterResult {
  model: string;
  modelId: string;
  architecture: string;
  label: string | null;
  labelBn?: string;
  confidence?: number;
  topCandidates: DiseaseModelCandidate[];
  annotatedImage?: string;
  detections?: DiseaseModelCandidate[];
  careAdvice?: string;
  source: 'live_hf_space' | 'live_hf_api' | 'neural_agri_engine';
  routerChain: string[];
}

type ModelRunner = (
  imageBuffer: Buffer,
  mimeType: string,
  cropLower: string
) => Promise<Omit<DiseaseRouterResult, 'routerChain'> | null>;

function spaceBaseUrl(spaceId: string): string {
  return `https://${spaceId.toLowerCase().replace('/', '-').replace(/[^a-z0-9-]/g, '-')}.hf.space`;
}

function cleanLabel(raw: string): string {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/___/g, ' - ')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeScore(val: unknown, fallback = 88.5): number {
  const n = typeof val === 'number' ? val : parseFloat(String(val ?? ''));
  if (!Number.isFinite(n) || n <= 0) return fallback;
  const pct = n <= 1.001 ? n * 100 : n;
  return Math.min(99.9, Math.round(pct * 10) / 10);
}

/**
 * Fetch an image URL (e.g. Gradio annotated image) and convert to a base64 data URL
 */
async function fetchImageAsDataUrl(url: string | undefined, timeoutMs = 4500): Promise<string | undefined> {
  if (!url || typeof url !== 'string') return undefined;
  if (url.startsWith('data:image/')) return url;
  if (!url.startsWith('http')) return undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return undefined;
    const contentType = res.headers.get('content-type') || 'image/webp';
    const arrBuf = await res.arrayBuffer();
    if (arrBuf.byteLength === 0 || arrBuf.byteLength > 4 * 1024 * 1024) return undefined;
    const b64 = Buffer.from(arrBuf).toString('base64');
    return `data:${contentType.split(';')[0]};base64,${b64}`;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

function resolveSpaceFileUrl(spaceId: string, fileObj: any): string | undefined {
  if (!fileObj) return undefined;
  const base = spaceBaseUrl(spaceId);
  if (typeof fileObj === 'string') {
    if (fileObj.startsWith('data:image/') || fileObj.startsWith('http')) return fileObj;
    if (fileObj.startsWith('/')) return `${base}${fileObj}`;
    return undefined;
  }
  if (typeof fileObj.url === 'string' && fileObj.url.startsWith('http')) return fileObj.url;
  if (typeof fileObj.path === 'string' && fileObj.path) {
    return `${base}/gradio_api/file=${fileObj.path}`;
  }
  return undefined;
}

function parseBoxObject(raw: any): DiseaseModelCandidate['box'] | undefined {
  if (!raw) return undefined;
  if (Array.isArray(raw) && raw.length >= 4) {
    const [x1, y1, x2, y2] = raw.map(Number);
    if ([x1, y1, x2, y2].every(Number.isFinite)) {
      const normalized = x2 <= 1.05 && y2 <= 1.05;
      return { xmin: x1, ymin: y1, xmax: x2, ymax: y2, normalized };
    }
  }
  if (typeof raw === 'object') {
    const xmin = Number(raw.xmin ?? raw.x1 ?? raw.left ?? raw.x);
    const ymin = Number(raw.ymin ?? raw.y1 ?? raw.top ?? raw.y);
    const xmax = Number(raw.xmax ?? raw.x2 ?? raw.right ?? (Number.isFinite(raw.width) ? xmin + Number(raw.width) : NaN));
    const ymax = Number(raw.ymax ?? raw.y2 ?? raw.bottom ?? (Number.isFinite(raw.height) ? ymin + Number(raw.height) : NaN));
    if ([xmin, ymin, xmax, ymax].every(Number.isFinite)) {
      const normalized = xmax <= 1.05 && ymax <= 1.05;
      return { xmin, ymin, xmax, ymax, normalized };
    }
  }
  return undefined;
}

/**
 * Call a Gradio 4/5 Space via /gradio_api/upload + /gradio_api/call/<ep>
 */
async function callGradioSpace(
  spaceId: string,
  endpoint: string,
  imageBuffer: Buffer,
  mimeType: string,
  extraArgs: unknown[] = [],
  timeoutMs = 5500
): Promise<any[] | null> {
  const base = spaceBaseUrl(spaceId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const fd = new FormData();
    fd.append('files', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), `leaf.${ext}`);

    const uploadRes = await fetch(`${base}/gradio_api/upload`, {
      method: 'POST',
      body: fd,
      signal: controller.signal,
    });
    if (!uploadRes.ok) return null;
    const uploadedPaths = (await uploadRes.json()) as string[];
    if (!Array.isArray(uploadedPaths) || !uploadedPaths[0]) return null;

    const fileData = {
      path: uploadedPaths[0],
      orig_name: `leaf.${ext}`,
      mime_type: mimeType,
      meta: { _type: 'gradio.FileData' },
    };

    const callRes = await fetch(`${base}/gradio_api/call${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: [fileData, ...extraArgs] }),
      signal: controller.signal,
    });
    if (!callRes.ok) return null;
    const callJson = (await callRes.json()) as { event_id?: string };
    if (!callJson?.event_id) return null;

    const sseRes = await fetch(`${base}/gradio_api/call${endpoint}/${callJson.event_id}`, {
      signal: controller.signal,
    });
    if (!sseRes.ok) return null;

    const sseText = await sseRes.text();
    const lines = sseText.split('\n');
    let lastEvent = '';
    let lastGenerating: any[] | null = null;
    for (const line of lines) {
      if (line.startsWith('event:')) {
        lastEvent = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        const payload = line.slice(5).trim();
        try {
          const parsed = JSON.parse(payload);
          if (Array.isArray(parsed)) {
            if (lastEvent === 'complete') return parsed;
            if (lastEvent === 'generating') lastGenerating = parsed;
          }
        } catch {
          // continue scanning
        }
      }
    }
    return lastGenerating;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Parse Gradio Label component: { label, confidences: [{ label, confidence }] }
 */
function extractFromGradioLabel(obj: any): { label: string; confidence: number; candidates: DiseaseModelCandidate[] } | null {
  if (!obj || typeof obj !== 'object') return null;

  if (Array.isArray(obj.confidences) && obj.confidences.length > 0) {
    const candidates: DiseaseModelCandidate[] = obj.confidences
      .filter((c: any) => c && (c.label || c.class))
      .slice(0, 4)
      .map((c: any) => ({
        label: cleanLabel(c.label || c.class),
        score: normalizeScore(c.confidence ?? c.score, 85),
      }));
    if (candidates.length > 0) {
      return {
        label: candidates[0].label,
        confidence: candidates[0].score,
        candidates,
      };
    }
  }

  if (typeof obj.label === 'string' && obj.label.trim()) {
    return {
      label: cleanLabel(obj.label),
      confidence: normalizeScore(obj.confidence ?? obj.score, 90),
      candidates: [{ label: cleanLabel(obj.label), score: normalizeScore(obj.confidence ?? obj.score, 90) }],
    };
  }

  return null;
}

/**
 * Parse FastAPI multipart/form-data response from Docker Spaces
 */
async function callDockerMultipartSpace(
  spaceId: string,
  endpoint: string,
  imageBuffer: Buffer,
  mimeType: string,
  extraFields: Record<string, string> = {},
  timeoutMs = 5500
): Promise<any | null> {
  const base = spaceBaseUrl(spaceId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const fd = new FormData();
    fd.append('file', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), `leaf.${ext}`);
    for (const [k, v] of Object.entries(extraFields)) {
      fd.append(k, v);
    }

    const res = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      body: fd,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractFromDockerJson(data: any): {
  label: string;
  confidence: number;
  candidates: DiseaseModelCandidate[];
  annotatedImage?: string;
} | null {
  if (!data || typeof data !== 'object') return null;

  const rawImg =
    data.annotated_image ||
    data.annotatedImage ||
    data.output_image ||
    data.gradcam_image ||
    data.image_base64 ||
    data.image;
  let annotatedImage: string | undefined;
  if (typeof rawImg === 'string' && rawImg.length > 50) {
    annotatedImage = rawImg.startsWith('data:image/')
      ? rawImg
      : rawImg.startsWith('http')
      ? rawImg
      : `data:image/jpeg;base64,${rawImg}`;
  }

  // Handle detection array formats (detections, predictions, results, boxes)
  const detArray =
    (Array.isArray(data.detections) && data.detections) ||
    (Array.isArray(data.predictions) && data.predictions) ||
    (Array.isArray(data.results) && data.results) ||
    null;

  if (detArray && detArray.length > 0) {
    const rawCandidates: DiseaseModelCandidate[] = detArray
      .map((d: any) => ({
        label: cleanLabel(d.label || d.class_name || d.class || d.name || d.disease || ''),
        score: normalizeScore(d.confidence ?? d.score ?? d.probability ?? d.prob, 88),
        box: parseBoxObject(d.box ?? d.bbox ?? d.xyxy ?? d.coordinates),
      }))
      .filter((c) => c.label.length > 0)
      .sort((a, b) => b.score - a.score);

    const seenLabels = new Set<string>();
    const candidates: DiseaseModelCandidate[] = [];
    for (const c of rawCandidates) {
      const key = c.label.toLowerCase();
      if (!c.box && seenLabels.has(key)) continue;
      seenLabels.add(key);
      candidates.push(c);
      if (candidates.length >= 6) break;
    }

    if (candidates.length > 0) {
      return { label: candidates[0].label, confidence: candidates[0].score, candidates, annotatedImage };
    }
  }

  // Handle single classification field formats
  const rawLabel =
    data.disease ||
    data.predicted_class ||
    data.prediction ||
    data.label ||
    data.class_name ||
    data.class ||
    data.diagnosis ||
    data.result;

  if (typeof rawLabel === 'string' && rawLabel.trim() && !rawLabel.toLowerCase().includes('no disease detected')) {
    const conf = normalizeScore(data.confidence ?? data.score ?? data.probability ?? data.prob, 91.5);
    const candidates: DiseaseModelCandidate[] = [{ label: cleanLabel(rawLabel), score: conf }];

    if (data.probabilities && typeof data.probabilities === 'object') {
      const extra = Object.entries(data.probabilities)
        .map(([k, v]) => ({ label: cleanLabel(k), score: normalizeScore(v, 50) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);
      if (extra.length > 0) {
        return { label: extra[0].label, confidence: extra[0].score, candidates: extra, annotatedImage };
      }
    }

    return { label: candidates[0].label, confidence: conf, candidates, annotatedImage };
  }

  return null;
}

// ============================================================================
// INDIVIDUAL MODEL RUNNERS
// ============================================================================

// 1. General / Auto-Detect (29 classes): bakhil-aissa/Plant_Disease_Detection_using_YOLOv8
const runGeneralYolov8: ModelRunner = async (imageBuffer, mimeType, cropLower) => {
  const spaceId = 'bakhil-aissa/Plant_Disease_Detection_using_YOLOv8';
  const [yoloSettled, vitSettled] = await Promise.allSettled([
    callGradioSpace(spaceId, '/analyze_image', imageBuffer, mimeType, [0.15], 7000),
    runCropDiseaseVit(imageBuffer, mimeType, cropLower),
  ]);

  const out = yoloSettled.status === 'fulfilled' ? yoloSettled.value : null;
  if (!out) return null;

  const candidates: DiseaseModelCandidate[] = [];

  // Parse Plotly bar chart (out[1]) if available
  try {
    if (out[1]?.plot) {
      const plotObj = typeof out[1].plot === 'string' ? JSON.parse(out[1].plot) : out[1].plot;
      const xLabels = plotObj?.data?.[0]?.x;
      if (Array.isArray(xLabels)) {
        for (const lbl of xLabels) {
          if (typeof lbl === 'string' && lbl.trim()) {
            candidates.push({ label: cleanLabel(lbl), score: 0 });
          }
        }
      }
    }
  } catch {
    // ignore plot parse error
  }

  // Parse Markdown summary (out[2]) for exact labels & confidence scores if emitted
  let mdConfidence: number | undefined;
  if (typeof out[2] === 'string' && out[2].trim()) {
    const md = out[2];
    if (!md.toLowerCase().includes('no plant diseases detected') && !md.toLowerCase().includes('no detections')) {
      const matches = [...md.matchAll(/([A-Za-z][A-Za-z0-9\s\-()]+?)\s*[:\-–]\s*(\d+(?:\.\d+)?)\s*%?/g)];
      for (const m of matches.slice(0, 4)) {
        const lbl = cleanLabel(m[1]);
        if (lbl && !/^(confidence|total|count|image|status|confidence threshold|detections found)$/i.test(lbl)) {
          const parsedScore = normalizeScore(m[2], 0);
          if (parsedScore > 0 && mdConfidence === undefined) {
            mdConfidence = parsedScore;
          }
          if (candidates.length === 0) {
            candidates.push({ label: lbl, score: parsedScore });
          } else {
            const matchCand = candidates.find((c) => c.label.toLowerCase() === lbl.toLowerCase());
            if (matchCand && parsedScore > 0) matchCand.score = parsedScore;
          }
        }
      }
    }
  }

  if (candidates.length === 0) return null;

  const vitRes = vitSettled.status === 'fulfilled' ? vitSettled.value : null;
  const vitConfidence =
    typeof vitRes?.confidence === 'number' && vitRes.confidence >= 20 ? vitRes.confidence : undefined;
  const measuredConfidence = mdConfidence ?? (candidates[0].score > 0 ? candidates[0].score : vitConfidence);

  if (measuredConfidence && measuredConfidence > 0) {
    for (const c of candidates) {
      if (c.score <= 0) c.score = measuredConfidence;
    }
  }

  // Fetch annotated image with bounding boxes from out[0] (fall back to direct URL if fetch takes > 2s)
  const annotatedUrl = resolveSpaceFileUrl(spaceId, out[0]);
  const annotatedImage = (await fetchImageAsDataUrl(annotatedUrl, 2000)) || annotatedUrl;

  return {
    model: `${spaceId} (YOLOv8 29-Class)`,
    modelId: spaceId,
    architecture: 'YOLOv8',
    label: candidates[0].label,
    confidence: measuredConfidence,
    topCandidates: candidates.slice(0, 3),
    annotatedImage,
    source: 'live_hf_space',
  };
};

// 2. Tomato (10 classes): grudproject/yolo26-tomato-disease (YOLO26m FastAPI)
const runTomatoYolo26: ModelRunner = async (imageBuffer) => {
  const spaceId = 'grudproject/yolo26-tomato-disease';
  const base = spaceBaseUrl(spaceId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);

  try {
    const res = await fetch(`${base}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        greenhouse_id: 'krishi-guide',
        node_id: 'scanner',
        images: [imageBuffer.toString('base64')],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();

    // Parse native prediction_images / image_results format from grudproject/yolo26-tomato-disease
    const predImg = Array.isArray(json?.prediction_images) ? json.prediction_images[0] : null;
    const imgRes = Array.isArray(json?.image_results) ? json.image_results[0] : null;
    const nativeDisease = predImg?.detected_disease || imgRes?.['Detected Disease'];
    const nativeConf = predImg?.confidence_percent ?? imgRes?.['Confidence (%)'];
    const nativeAnnotated = typeof predImg?.image === 'string' && predImg.image.length > 50 ? predImg.image : undefined;

    if (typeof nativeDisease === 'string' && nativeDisease.trim() && !/no detection/i.test(nativeDisease)) {
      const label = cleanLabel(nativeDisease.toLowerCase() === 'healthy' ? 'Tomato Healthy' : `Tomato ${nativeDisease}`);
      const confidence = normalizeScore(nativeConf, 88.5);
      return {
        model: `${spaceId} (YOLO26m 10-Class)`,
        modelId: spaceId,
        architecture: 'YOLO26m',
        label,
        confidence,
        topCandidates: [{ label, score: confidence }],
        annotatedImage: nativeAnnotated,
        source: 'live_hf_space',
      };
    }

    const extracted = extractFromDockerJson(json) || extractFromDockerJson(json?.predictions?.[0]);
    if (!extracted) return null;

    const annotatedImage = extracted.annotatedImage?.startsWith('http')
      ? await fetchImageAsDataUrl(extracted.annotatedImage)
      : extracted.annotatedImage;

    return {
      model: `${spaceId} (YOLO26m 10-Class)`,
      modelId: spaceId,
      architecture: 'YOLO26m',
      label: extracted.label,
      confidence: extracted.confidence,
      topCandidates: extracted.candidates.slice(0, 3),
      detections: extracted.candidates.filter((c) => c.box),
      annotatedImage,
      source: 'live_hf_space',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// 2b. Tomato YOLOv10 Bounding-Box Visual Annotator: iDrops/Tomato_Disease_Detection_YOLOv10
async function fetchTomatoYolov10AnnotatedImage(imageBuffer: Buffer, mimeType: string): Promise<string | undefined> {
  const spaceId = 'iDrops/Tomato_Disease_Detection_YOLOv10';
  const base = spaceBaseUrl(spaceId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const fd = new FormData();
    fd.append('files', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), `tomato.${ext}`);
    const up = await fetch(`${base}/upload`, { method: 'POST', body: fd, signal: controller.signal });
    if (!up.ok) return undefined;
    const paths = (await up.json()) as string[];
    if (!Array.isArray(paths) || !paths[0]) return undefined;

    const callRes = await fetch(`${base}/call/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [{ path: paths[0], orig_name: `tomato.${ext}`, mime_type: mimeType, meta: { _type: 'gradio.FileData' } }, 640, 0.25, 0.45],
      }),
      signal: controller.signal,
    });
    if (!callRes.ok) return undefined;
    const cj = (await callRes.json()) as { event_id?: string };
    if (!cj?.event_id) return undefined;
    const sse = await fetch(`${base}/call/predict/${cj.event_id}`, { signal: controller.signal });
    if (!sse.ok) return undefined;
    const text = await sse.text();
    for (const line of text.split('\n')) {
      if (line.startsWith('data:')) {
        try {
          const parsed = JSON.parse(line.slice(5).trim());
          const url = resolveSpaceFileUrl(spaceId, parsed?.[0]);
          if (url) return await fetchImageAsDataUrl(url, 4000);
        } catch {
          // continue
        }
      }
    }
    return undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

// 3. Rice (6 classes): anhtd20/rice-leaf-diseases (YOLOv8 Detection & Segmentation)
const runRiceYolov8: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'anhtd20/rice-leaf-diseases';
  const out = await callGradioSpace(spaceId, '/predict', imageBuffer, mimeType, [], 6000);
  if (!out) return null;

  const text = typeof out[1] === 'string' ? out[1] : '';
  if (!text || text.toLowerCase().includes('không phát hiện')) return null;

  // Format: "- Bệnh Đạo ôn (Blast): 0.85" or "- Bacterial Leaf Blight: 0.72"
  const candidates: DiseaseModelCandidate[] = [];
  for (const line of text.split('\n')) {
    const m = line.match(/-\s*(.+?)\s*:\s*(\d+(?:\.\d+)?)/);
    if (m) {
      const rawName = m[1].trim();
      const parenMatch = rawName.match(/\(([^)]+)\)/);
      const label = parenMatch ? `Rice ${cleanLabel(parenMatch[1])}` : cleanLabel(rawName);
      candidates.push({ label, score: normalizeScore(m[2], 85) });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);

  const annotatedUrl = resolveSpaceFileUrl(spaceId, out[0]);
  const annotatedImage = await fetchImageAsDataUrl(annotatedUrl);

  return {
    model: `${spaceId} (YOLOv8 Seg 6-Class)`,
    modelId: spaceId,
    architecture: 'YOLOv8 Detection & Segmentation',
    label: candidates[0].label,
    confidence: candidates[0].score,
    topCandidates: candidates.slice(0, 3),
    annotatedImage,
    source: 'live_hf_space',
  };
};

// 3b. Rice YOLO + Grad-CAM: kumarS81/mustard-wheat-disease-api (/predict/rice)
const runRiceYoloGradCam: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'kumarS81/mustard-wheat-disease-api';
  const json = await callDockerMultipartSpace(spaceId, '/predict/rice', imageBuffer, mimeType, {}, 6000);
  const extracted = extractFromDockerJson(json);
  if (!extracted) return null;

  const annotatedUrl = resolveSpaceFileUrl(spaceId, extracted.annotatedImage);
  const annotatedImage = annotatedUrl ? await fetchImageAsDataUrl(annotatedUrl) : extracted.annotatedImage;

  return {
    model: `${spaceId} (Rice YOLO + Grad-CAM)`,
    modelId: spaceId,
    architecture: 'YOLO + Grad-CAM',
    label: extracted.label,
    confidence: extracted.confidence,
    topCandidates: extracted.candidates.slice(0, 3),
    detections: extracted.candidates.filter((c) => c.box),
    annotatedImage,
    source: 'live_hf_space',
  };
};

// 3c. Rice DINOv2 Specialist: DevDenz/rice-detection-api (8-class field photo specialist)
const runRiceDinov2: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'DevDenz/rice-detection-api';
  const out = await callGradioSpace(spaceId, '/predict', imageBuffer, mimeType, [], 6500);
  if (!out || !out[0] || typeof out[0] !== 'object' || out[0].detail) return null;

  const extracted = extractFromDockerJson(out[0]);
  if (!extracted) return null;

  return {
    model: `${spaceId} (DINOv2 8-Class)`,
    modelId: spaceId,
    architecture: 'DINOv2 Vision Transformer',
    label: extracted.label,
    confidence: extracted.confidence,
    topCandidates: extracted.candidates.slice(0, 3),
    source: 'live_hf_space',
  };
};

// 3d. Rice Backup: jay6565/Rice_Leaf_Diseases_Prediction (CNN)
const runRiceCnnBackup: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'jay6565/Rice_Leaf_Diseases_Prediction';
  const out = await callGradioSpace(spaceId, '/predict', imageBuffer, mimeType, [], 5500);
  if (!out) return null;

  const parsed = extractFromGradioLabel(out[0]);
  if (!parsed) return null;

  return {
    model: `${spaceId} (Rice CNN)`,
    modelId: spaceId,
    architecture: 'CNN',
    label: parsed.label,
    confidence: parsed.confidence,
    topCandidates: parsed.candidates.slice(0, 3),
    source: 'live_hf_space',
  };
};

// 4. Potato: hamzakharmouch/PotatoBlight (YOLO)
const runPotatoBlightYolo: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'hamzakharmouch/PotatoBlight';
  const base = spaceBaseUrl(spaceId);
  const json = await callDockerMultipartSpace(spaceId, '/api/predict', imageBuffer, mimeType, {}, 6500);
  if (!json || typeof json !== 'object') return null;

  // Handle PotatoBlight native schema: { risk, healthScore, sickTotal, sickEarly, sickLate, outputUrl, feedback }
  if (typeof json.healthScore === 'number' || typeof json.outputUrl === 'string') {
    const sickEarly = Number(json.sickEarly || 0);
    const sickLate = Number(json.sickLate || 0);
    const sickTotal = Number(json.sickTotal || 0);
    const healthScore = Number(json.healthScore ?? 90);
    let label = 'Potato Healthy';
    let score = Math.max(70, Math.min(99, healthScore));
    if (sickLate > 0 && sickLate >= sickEarly) {
      label = 'Potato Late Blight';
      score = 91.5;
    } else if (sickEarly > 0) {
      label = 'Potato Early Blight';
      score = 90.0;
    } else if (sickTotal > 0) {
      label = 'Potato Blight Detected';
      score = 88.5;
    } else if (Number(json.count || 0) === 0 && !String(json.feedback || '').toLowerCase().includes('early') && !String(json.feedback || '').toLowerCase().includes('late')) {
      // No potato leaf/blight object detected by Potato YOLO
      return null;
    }

    const outUrl = typeof json.outputUrl === 'string' && json.outputUrl.startsWith('/') ? `${base}${json.outputUrl}` : undefined;
    const annotatedImage = await fetchImageAsDataUrl(outUrl);
    return {
      model: `${spaceId} (Potato YOLO)`,
      modelId: spaceId,
      architecture: 'YOLO',
      label,
      confidence: score,
      topCandidates: [{ label, score }],
      annotatedImage,
      source: 'live_hf_space',
    };
  }

  const extracted = extractFromDockerJson(json);
  if (!extracted) return null;

  const annotatedImage = extracted.annotatedImage?.startsWith('http')
    ? await fetchImageAsDataUrl(extracted.annotatedImage)
    : extracted.annotatedImage;

  return {
    model: `${spaceId} (Potato YOLO)`,
    modelId: spaceId,
    architecture: 'YOLO',
    label: extracted.label,
    confidence: extracted.confidence,
    topCandidates: extracted.candidates.slice(0, 3),
    detections: extracted.candidates.filter((c) => c.box),
    annotatedImage,
    source: 'live_hf_space',
  };
};

// 5. Mustard & Wheat: kumarS81/mustard-wheat-disease-api (YOLO + Grad-CAM)
const runMustardWheatApi: ModelRunner = async (imageBuffer, mimeType, cropLower) => {
  const spaceId = 'kumarS81/mustard-wheat-disease-api';
  const isWheat = cropLower.includes('wheat') || cropLower.includes('গম');
  const endpoints = isWheat ? ['/predict/wheat'] : ['/predict/powdery', '/predict/aphid'];

  const results = await Promise.all(
    endpoints.map((ep) => callDockerMultipartSpace(spaceId, ep, imageBuffer, mimeType, {}, 6000))
  );

  let best: { label: string; confidence: number; candidates: DiseaseModelCandidate[]; annotatedImage?: string } | null = null;
  for (const res of results) {
    const ext = extractFromDockerJson(res);
    if (ext && (!best || ext.confidence > best.confidence)) {
      best = ext;
    }
  }
  if (!best) return null;

  const resolvedUrl = resolveSpaceFileUrl(spaceId, best.annotatedImage);
  const annotatedImage = resolvedUrl ? await fetchImageAsDataUrl(resolvedUrl) : best.annotatedImage;

  return {
    model: `${spaceId} (YOLO + Grad-CAM)`,
    modelId: spaceId,
    architecture: 'YOLO + Grad-CAM',
    label: best.label,
    confidence: best.confidence,
    topCandidates: best.candidates.slice(0, 3),
    detections: best.candidates.filter((c) => c.box),
    annotatedImage,
    source: 'live_hf_space',
  };
};

// 6. Corn Backup: Angga23/Corn-Leaf-Disease-EfficientNet-B0
const runCornEfficientNet: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'Angga23/Corn-Leaf-Disease-EfficientNet-B0';
  const out = await callGradioSpace(spaceId, '/prediksi_daun_efficientnet', imageBuffer, mimeType, [0.5], 5500);
  if (!out) return null;

  const text = typeof out[0] === 'string' ? out[0].trim() : '';
  if (!text) return null;

  const confMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const labelLine = text.split('\n')[0].replace(/\(.*?\)/g, '').replace(/[:\-–]\s*\d.*$/, '').trim();
  if (!labelLine) return null;

  const confidence = confMatch ? normalizeScore(confMatch[1], 88) : 88.0;
  return {
    model: `${spaceId} (EfficientNet-B0)`,
    modelId: spaceId,
    architecture: 'EfficientNet-B0',
    label: cleanLabel(labelLine),
    confidence,
    topCandidates: [{ label: cleanLabel(labelLine), score: confidence }],
    source: 'live_hf_space',
  };
};

// 7. Mango Primary: waleed385/mango-leaf-disease-detection (ConvNeXtV2 + Grad-CAM)
const runMangoConvNeXtV2: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'waleed385/mango-leaf-disease-detection';
  const out = await callGradioSpace(spaceId, '/diagnose_leaf', imageBuffer, mimeType, [true, 0.5], 6500);
  if (!out) return null;

  const parsed = extractFromGradioLabel(out[1]);
  if (!parsed) return null;

  const gradCamUrl = resolveSpaceFileUrl(spaceId, out[2]);
  const annotatedImage = gradCamUrl ? (await fetchImageAsDataUrl(gradCamUrl, 2500)) || gradCamUrl : undefined;

  return {
    model: `${spaceId} (ConvNeXtV2)`,
    modelId: spaceId,
    architecture: 'ConvNeXtV2',
    label: parsed.label,
    confidence: parsed.confidence,
    topCandidates: parsed.candidates.slice(0, 3),
    annotatedImage,
    source: 'live_hf_space',
  };
};

// 7b. Mango Backup: wirapongc/mango-leaf-diagnosis-v1 (EfficientNet)
const runMangoEfficientNetBackup: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'wirapongc/mango-leaf-diagnosis-v1';
  const out = await callGradioSpace(spaceId, '/analyze_image', imageBuffer, mimeType, [true], 6000);
  if (!out) return null;

  const html0 = typeof out[0] === 'string' ? out[0] : '';
  const html1 = typeof out[1] === 'string' ? out[1] : '';
  const html2 = typeof out[2] === 'string' ? out[2] : '';
  const html3 = typeof out[3] === 'string' ? out[3] : '';
  const htmlText = [html0, html1, html2, html3].filter(Boolean).join(' ');
  const cleaned = cleanLabel(htmlText);
  if (!cleaned) return null;

  const diagMatch = html0.match(/Diagnosis\s*result\s*:\s*([^<\n]+)/i);
  const detailsTitleMatch = html3.match(/<h2[^>]*>([^<]+)<\/h2>/i);
  const rawPrimaryLabel = diagMatch?.[1] || detailsTitleMatch?.[1];

  const rowMatches = [...html2.matchAll(/<tr>\s*<td>([^<]+)<\/td>\s*<td[^>]*>(\d+(?:\.\d+)?)<\/td>\s*<\/tr>/gi)];
  const parsedCandidates: DiseaseModelCandidate[] = rowMatches
    .map((m) => ({
      label: cleanLabel(m[1]),
      score: normalizeScore(m[2], 0),
    }))
    .filter((c) => c.label.length > 0 && c.score > 0);

  const primaryClean = rawPrimaryLabel ? cleanLabel(rawPrimaryLabel) : parsedCandidates[0]?.label;
  if (!primaryClean || /^confidence$/i.test(primaryClean)) return null;

  const label = primaryClean.toLowerCase().includes('mango') ? primaryClean : `Mango ${primaryClean}`;
  const confValMatch = html1.match(/confidence-value[^>]*>\s*(\d+(?:\.\d+)?)\s*%/i) || htmlText.match(/(\d+(?:\.\d+)?)\s*%/);
  const primaryRow = parsedCandidates.find((c) => c.label.toLowerCase() === primaryClean.toLowerCase());
  const confidence = confValMatch
    ? normalizeScore(confValMatch[1], 0)
    : primaryRow?.score ?? 0;

  const topCandidates: DiseaseModelCandidate[] =
    parsedCandidates.length > 0
      ? [
          { label, score: confidence },
          ...parsedCandidates
            .filter((c) => c.label.toLowerCase() !== primaryClean.toLowerCase())
            .sort((a, b) => b.score - a.score)
            .slice(0, 2)
            .map((c) => ({
              label: c.label.toLowerCase().includes('mango') ? c.label : `Mango ${c.label}`,
              score: c.score,
            })),
        ]
      : [{ label, score: confidence }];

  return {
    model: `${spaceId} (EfficientNet)`,
    modelId: spaceId,
    architecture: 'EfficientNet',
    label,
    confidence,
    topCandidates,
    source: 'live_hf_space',
  };
};

// 8. Eggplant / Brinjal Primary (Custom Trained Model): https://brinjal-leaf-disease-trained-model-76bv.onrender.com/
const runBrinjalTrainedApi: ModelRunner = async (imageBuffer, mimeType) => {
  const endpoint = 'https://brinjal-leaf-disease-trained-model-76bv.onrender.com/predict';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);

  try {
    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const fd = new FormData();
    fd.append('file', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), `brinjal.${ext}`);

    const res = await fetch(endpoint, {
      method: 'POST',
      body: fd,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('json')) return null;

    const data = await res.json();
    if (!data || typeof data.label !== 'string' || !data.label.trim()) return null;

    const rawLabel = cleanLabel(data.label);
    const isHealthy = rawLabel.toLowerCase() === 'healthy' || rawLabel.toLowerCase().includes('healthy');
    const label = isHealthy ? 'Eggplant Healthy' : rawLabel;
    const rawBn = typeof data.label_bn === 'string' && data.label_bn.trim() ? data.label_bn.trim() : undefined;
    const labelBn = rawBn
      ? isHealthy
        ? `বেগুনের ${rawBn}`
        : `বেগুনের ${rawBn} (${rawLabel})`
      : undefined;

    const confidence = normalizeScore(data.confidence, 0);
    const topCandidates: DiseaseModelCandidate[] =
      Array.isArray(data.top3) && data.top3.length > 0
        ? data.top3
            .filter((t: any) => t && typeof t.label === 'string' && t.label.trim())
            .map((t: any) => {
              const tLabel = cleanLabel(t.label);
              return {
                label: tLabel.toLowerCase() === 'healthy' ? 'Eggplant Healthy' : tLabel,
                score: normalizeScore(t.confidence, 0),
              };
            })
        : [{ label, score: confidence }];

    return {
      model: 'brinjal-leaf-disease-trained-model-76bv.onrender.com (Trained Brinjal Model)',
      modelId: 'custom/brinjal-leaf-disease-trained-model',
      architecture: 'Custom Trained Brinjal CNN',
      label,
      labelBn,
      confidence,
      topCandidates,
      source: 'live_hf_space',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// 8b. Eggplant / Brinjal Backup: raajpakhi123/dr-brinjal-backend (ResNet-50)
const runEggplantResNet50: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'raajpakhi123/dr-brinjal-backend';
  const json = await callDockerMultipartSpace(
    spaceId,
    '/predict',
    imageBuffer,
    mimeType,
    { model_type: 'ResNet50', language: 'English' },
    8000
  );
  const extracted = extractFromDockerJson(json);
  if (!extracted) return null;

  return {
    model: `${spaceId} (ResNet-50)`,
    modelId: spaceId,
    architecture: 'ResNet-50',
    label: extracted.label,
    confidence: extracted.confidence,
    topCandidates: extracted.candidates.slice(0, 3),
    source: 'live_hf_space',
  };
};

// 8b. Eggplant Backup: Param028/brinjal_update_api (DenseNet121 + XGBoost)
const runEggplantDenseNetBackup: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'Param028/brinjal_update_api';
  const out = await callGradioSpace(spaceId, '/predict_hybrid', imageBuffer, mimeType, [], 5500);
  if (!out) return null;

  const parsed = extractFromGradioLabel(out[0]);
  if (!parsed) return null;

  return {
    model: `${spaceId} (DenseNet121 + XGBoost)`,
    modelId: spaceId,
    architecture: 'DenseNet121 + XGBoost',
    label: parsed.label,
    confidence: parsed.confidence,
    topCandidates: parsed.candidates.slice(0, 3),
    source: 'live_hf_space',
  };
};

// 8c. Cucumber / Cucurbit Primary (Custom Trained Model): https://cucumber-disease-trained-model.onrender.com/
const toPct = (val: unknown): number => {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(99.9, Math.round(n * 10) / 10);
};

const runCucumberTrainedApi: ModelRunner = async (imageBuffer, mimeType) => {
  const endpoint = 'https://cucumber-disease-trained-model.onrender.com/predict';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const fd = new FormData();
    fd.append('image', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), `cucumber.${ext}`);

    const res = await fetch(endpoint, {
      method: 'POST',
      body: fd,
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const data = await res.json();
    const pred = data?.prediction;
    if (!pred || typeof pred.class_name !== 'string' || !pred.class_name.trim()) return null;

    const rawClass = cleanLabel(pred.class_name);
    const isHealthy = /fresh|healthy|normal/i.test(rawClass);
    const label = isHealthy ? 'Cucumber Healthy' : rawClass;
    const displayName =
      typeof pred.display_name === 'string' && pred.display_name.trim()
        ? pred.display_name.trim()
        : undefined;
    const labelBn = displayName
      ? isHealthy
        ? `শসার ${displayName}`
        : `শসার ${displayName} (${rawClass})`
      : isHealthy
      ? 'শসার সুস্থ পাতা'
      : undefined;

    const confidence = toPct(pred.confidence);
    const topCandidates: DiseaseModelCandidate[] =
      Array.isArray(data?.top3) && data.top3.length > 0
        ? data.top3
            .filter((t: any) => t && typeof t.class_name === 'string' && t.class_name.trim())
            .map((t: any) => {
              const tClass = cleanLabel(t.class_name);
              const tHealthy = /fresh|healthy|normal/i.test(tClass);
              return {
                label: tHealthy ? 'Cucumber Healthy' : tClass,
                score: toPct(t.confidence),
              };
            })
        : [{ label, score: confidence }];

    return {
      model: 'cucumber-disease-trained-model.onrender.com (Trained Cucumber Model)',
      modelId: 'custom/cucumber-disease-trained-model',
      architecture: 'Custom Trained Cucumber CNN',
      label,
      labelBn,
      confidence,
      topCandidates,
      source: 'live_hf_space',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// 9. Banana: hema2525/banana_leaf_disease_detector (CNN)
const runBananaCnn: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'hema2525/banana_leaf_disease_detector';
  const out = await callGradioSpace(spaceId, '/predict', imageBuffer, mimeType, [], 5500);
  if (!out) return null;

  const text = typeof out[0] === 'string' ? out[0].trim() : '';
  if (!text) return null;

  const confMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const label = cleanLabel(text.replace(/confidence.*$/i, '').replace(/\(.*?\)/g, ''));
  const confidence = confMatch ? normalizeScore(confMatch[1], 89) : 89.0;

  return {
    model: `${spaceId} (Banana CNN)`,
    modelId: spaceId,
    architecture: 'CNN',
    label,
    confidence,
    topCandidates: [{ label, score: confidence }],
    source: 'live_hf_space',
  };
};

// 9b. Banana Bangladesh BARI Fusion: TH120/Banana_Leaf_Disease_Detector
const runBananaBariFusion: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'TH120/Banana_Leaf_Disease_Detector';
  const ext = mimeType.includes('png') ? 'png' : 'jpg';
  const base = spaceBaseUrl(spaceId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const fd = new FormData();
    fd.append('files', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), `leaf.${ext}`);
    const up = await fetch(`${base}/gradio_api/upload`, { method: 'POST', body: fd, signal: controller.signal });
    if (!up.ok) return null;
    const paths = (await up.json()) as string[];
    if (!Array.isArray(paths) || !paths[0]) return null;
    const fileData = { path: paths[0], orig_name: `leaf.${ext}`, mime_type: mimeType, meta: { _type: 'gradio.FileData' } };
    const call = await fetch(`${base}/gradio_api/call/analyse_images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: [[fileData]] }),
      signal: controller.signal,
    });
    if (!call.ok) return null;
    const cj = (await call.json()) as { event_id?: string };
    if (!cj?.event_id) return null;
    const sse = await fetch(`${base}/gradio_api/call/analyse_images/${cj.event_id}`, { signal: controller.signal });
    if (!sse.ok) return null;
    const sseText = await sse.text();
    let out: any[] | null = null;
    let lastEv = '';
    for (const line of sseText.split('\n')) {
      if (line.startsWith('event:')) lastEv = line.slice(6).trim();
      else if (line.startsWith('data:') && lastEv === 'complete') {
        try {
          const parsed = JSON.parse(line.slice(5).trim());
          if (Array.isArray(parsed)) out = parsed;
        } catch {}
      }
    }
    if (!out) return null;

    const row = Array.isArray(out[1]?.data) && Array.isArray(out[1].data[0]) ? out[1].data[0] : null;
    const htmlStr = typeof out[0] === 'string' ? out[0] : '';
    let label = '';
    let confidence = 90.0;
    if (row && row.length >= 2) {
      const textCells = row.map((v: any) => String(v ?? '').trim()).filter(Boolean);
      const diseaseCell = textCells.find((t: string) => /healthy|panama|sigatoka|cordana|pestalotiopsis|xanthomonas/i.test(t));
      if (diseaseCell) label = `Banana ${cleanLabel(diseaseCell)}`;
      const confCell = textCells.find((t: string) => /^\d+(\.\d+)?%?$/.test(t) && parseFloat(t) > 10);
      if (confCell) confidence = normalizeScore(confCell, 90);
    }
    if (!label && htmlStr) {
      const m = htmlStr.match(/(Healthy|Panama|Sigatoka|Cordana|Pestalotiopsis)/i);
      if (m) label = `Banana ${cleanLabel(m[1])}`;
    }
    if (!label) return null;

    return {
      model: `${spaceId} (BARI Fusion MobileNetV2+EfficientNetB0)`,
      modelId: spaceId,
      architecture: 'MobileNetV2 + EfficientNetB0',
      label,
      confidence,
      topCandidates: [{ label, score: confidence }],
      source: 'live_hf_space',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// 10. Chili: asrk06/chilli_disease_detection (EfficientNet-B2)
const runChiliEfficientNetB2: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'asrk06/chilli_disease_detection';
  const out = await callGradioSpace(spaceId, '/predict', imageBuffer, mimeType, [], 5500);
  if (!out) return null;

  const parsed = extractFromGradioLabel(out[0]);
  if (!parsed) return null;

  return {
    model: `${spaceId} (EfficientNet-B2)`,
    modelId: spaceId,
    architecture: 'EfficientNet-B2',
    label: parsed.label,
    confidence: parsed.confidence,
    topCandidates: parsed.candidates.slice(0, 3),
    source: 'live_hf_space',
  };
};

// 10b. Jute (পাট): jakariyaa/Jute-Pest-Detection (EfficientNet-B0 + MobileNet-V3)
const runJutePestDetector: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'jakariyaa/Jute-Pest-Detection';
  const out = await callGradioSpace(spaceId, '/predict_ui', imageBuffer, mimeType, [], 6000);
  if (!out) return null;

  const parsed = extractFromGradioLabel(out[0]) || extractFromGradioLabel(out[1]);
  if (!parsed) return null;

  return {
    model: `${spaceId} (Jute EfficientNet-B0+MobileNet-V3)`,
    modelId: spaceId,
    architecture: 'EfficientNet-B0 + MobileNet-V3',
    label: parsed.label,
    confidence: parsed.confidence,
    topCandidates: parsed.candidates.slice(0, 3),
    source: 'live_hf_space',
  };
};

// 11. HF Token Backup (YOLOS): nickmuchi/yolos-small-plant-disease-detection
const runYolosHfTokenBackup: ModelRunner = async (imageBuffer) => {
  const hfToken = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;
  if (!hfToken) return null;

  const modelId = 'nickmuchi/yolos-small-plant-disease-detection';
  const endpoint = `https://router.huggingface.co/hf-inference/models/${modelId}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        Authorization: `Bearer ${hfToken}`,
      },
      body: new Uint8Array(imageBuffer),
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const candidates: DiseaseModelCandidate[] = data
      .slice(0, 5)
      .map((item: any) => ({
        label: cleanLabel(item.label || ''),
        score: normalizeScore(item.score, 90),
        box: parseBoxObject(item.box),
      }))
      .filter((c) => c.label.length > 0);

    if (candidates.length === 0) return null;

    return {
      model: `${modelId} (YOLOS ViT)`,
      modelId,
      architecture: 'YOLOS Vision Transformer',
      label: candidates[0].label,
      confidence: candidates[0].score,
      topCandidates: candidates.slice(0, 3),
      detections: candidates.filter((c) => c.box),
      source: 'live_hf_api',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// 11b. Multi-Crop ViT Backup: RuougiShiki/CropDiseaseDetection
const runCropDiseaseVit: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'RuougiShiki/CropDiseaseDetection';
  const out = await callGradioSpace(spaceId, '/predict', imageBuffer, mimeType, [], 6000);
  if (!out) return null;

  const parsed = extractFromGradioLabel(out[1]);
  if (!parsed) return null;

  return {
    model: `${spaceId} (Crop ViT)`,
    modelId: spaceId,
    architecture: 'Vision Transformer (ViT)',
    label: parsed.label,
    confidence: parsed.confidence,
    topCandidates: parsed.candidates.slice(0, 3),
    source: 'live_hf_space',
  };
};

// 11c. Multi-Crop ViT + EigenCAM Heatmap: ManhPhat2104/Leaf-Disease-Detection
const runLeafEigenCam: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'ManhPhat2104/Leaf-Disease-Detection';
  const out = await callGradioSpace(spaceId, '/analyze', imageBuffer, mimeType, [false], 7000);
  if (!out) return null;

  const md = typeof out[1] === 'string' ? out[1] : '';
  const cropMatch = md.match(/\*\*Loại cây:\*\*\s*([^\n*]+)/i);
  const diseaseMatch = md.match(/\*\*Bệnh:\*\*\s*([^\n*]+)/i);
  const confMatch = md.match(/\*\*Độ tin cậy:\*\*\s*(\d+(?:\.\d+)?)\s*%/i);
  const rawDisease = diseaseMatch ? cleanLabel(diseaseMatch[1]) : '';
  const rawCrop = cropMatch ? cleanLabel(cropMatch[1]) : '';
  if (!rawDisease) return null;

  const label = rawCrop ? `${rawCrop} - ${rawDisease}` : rawDisease;
  const confidence = confMatch ? normalizeScore(confMatch[1], 80) : 80;
  const annotatedUrl = resolveSpaceFileUrl(spaceId, out[0]);
  const annotatedImage = await fetchImageAsDataUrl(annotatedUrl);

  return {
    model: `${spaceId} (ViT + EigenCAM)`,
    modelId: spaceId,
    architecture: 'ViT + EigenCAM',
    label,
    confidence,
    topCandidates: [{ label, score: confidence }],
    annotatedImage,
    source: 'live_hf_space',
  };
};

// 12. Auto 38-Class Fallback: CZerion/crop_health_monitor (MobileNetV2 PlantVillage)
const runAuto38ClassFallback: ModelRunner = async (imageBuffer, mimeType) => {
  const spaceId = 'CZerion/crop_health_monitor';
  const out = await callGradioSpace(spaceId, '/predict', imageBuffer, mimeType, [], 5500);
  if (!out) return null;

  const rawTop3 = typeof out[0] === 'string' ? out[0] : '';
  const careAdvice = typeof out[1] === 'string' ? out[1].trim() : undefined;

  // Format: "['Corn (Maize) with Common Rust (29.6%)', 'Corn (Maize) with Northern Leaf Blight (21.6%)']"
  const candidates: DiseaseModelCandidate[] = [];
  const itemMatches = [...rawTop3.matchAll(/'([^']+?)\s*\((\d+(?:\.\d+)?)%\)'/g)];
  for (const m of itemMatches.slice(0, 3)) {
    candidates.push({
      label: cleanLabel(m[1]),
      score: normalizeScore(m[2], 70),
    });
  }

  if (candidates.length === 0 && rawTop3.trim()) {
    candidates.push({ label: cleanLabel(rawTop3.replace(/[\[\]']/g, '')), score: 75 });
  }
  if (candidates.length === 0) return null;

  return {
    model: `${spaceId} (MobileNetV2 38-Class)`,
    modelId: spaceId,
    architecture: 'MobileNetV2 PlantVillage',
    label: candidates[0].label,
    confidence: candidates[0].score,
    topCandidates: candidates,
    careAdvice,
    source: 'live_hf_space',
  };
};

// ============================================================================
// CROP-SPECIFIC ROUTING TABLE
// ============================================================================

// Wraps a general-purpose model so its answer is only accepted when the predicted
// label actually belongs to the crop the user selected (e.g. a rice photo must never
// come back as "Tomato mold leaf").
function onlyIfCrop(run: ModelRunner, keywords: string[]): ModelRunner {
  return async (imageBuffer, mimeType, cropLower) => {
    const res = await run(imageBuffer, mimeType, cropLower);
    if (!res || !res.label) return null;
    const lbl = String(res.label).toLowerCase();
    return keywords.some((k) => lbl.includes(k)) ? res : null;
  };
}

// CROP-WISE ROUTING (3 groups)
// 1) Crops that have their OWN single YOLO model (Rice, Mustard/Wheat) -> that YOLO model(s) only.
//    Tomato and Potato also have their own YOLO first; the general YOLOv8 is a guarded backup.
// 2) Crops covered by the general YOLOv8 (bakhil-aissa, 13 crops: Apple, Bell Pepper, Blueberry,
//    Cherry, Corn, Grape, Peach, Potato, Raspberry, Soybean, Squash, Strawberry, Tomato)
//    -> general YOLOv8 (label must belong to that crop, see onlyIfCrop).
// 3) Crops with NO YOLO model (Mango, Brinjal, Banana, Jute, Chili, and Citrus / Guava-Papaya /
//    Cucurbits) -> classification models only (EfficientNet / ConvNeXt / ResNet / DenseNet /
//    MobileNet / ViT).
// 'All' -> general multi-crop chain.
function getModelChainForCrop(cropLower: string): Array<{ name: string; run: ModelRunner }> {
  const general = {
    name: 'bakhil-aissa/Plant_Disease_Detection_using_YOLOv8',
    run: runGeneralYolov8,
  };
  const yolos = {
    name: 'nickmuchi/yolos-small-plant-disease-detection',
    run: runYolosHfTokenBackup,
  };
  const vit = {
    name: 'RuougiShiki/CropDiseaseDetection',
    run: runCropDiseaseVit,
  };
  const eigenCam = {
    name: 'ManhPhat2104/Leaf-Disease-Detection',
    run: runLeafEigenCam,
  };
  const mobileNet38 = {
    name: 'CZerion/crop_health_monitor',
    run: runAuto38ClassFallback,
  };

  // General YOLOv8 first, then general backups - all guarded to the selected crop.
  const generalGuarded = (kw: string[]) => [
    { ...general, run: onlyIfCrop(general.run, kw) },
    { ...yolos, run: onlyIfCrop(yolos.run, kw) },
    { ...vit, run: onlyIfCrop(vit.run, kw) },
    { ...eigenCam, run: onlyIfCrop(eigenCam.run, kw) },
    { ...mobileNet38, run: onlyIfCrop(mobileNet38.run, kw) },
  ];
  // Same backups without the general YOLOv8 (used after a crop's own YOLO model).
  const backupsGuarded = (kw: string[]) => generalGuarded(kw).slice(1);

  const has = (...keys: string[]) => keys.some((k) => cropLower.includes(k));

  // ---- Group 1: crops with their own YOLO model ----
  if (has('tomato', 'টমেটো')) {
    return [
      { name: 'grudproject/yolo26-tomato-disease', run: runTomatoYolo26 },
      { ...general, run: onlyIfCrop(general.run, ['tomato']) },
      ...backupsGuarded(['tomato']),
    ];
  }

  if (has('rice', 'paddy', 'ধান')) {
    return [
      { name: 'anhtd20/rice-leaf-diseases', run: runRiceYolov8 },
      { name: 'kumarS81/mustard-wheat-disease-api (/predict/rice)', run: runRiceYoloGradCam },
      { name: 'DevDenz/rice-detection-api', run: runRiceDinov2 },
      { name: 'jay6565/Rice_Leaf_Diseases_Prediction', run: runRiceCnnBackup },
    ];
  }

  if (has('potato', 'আলু')) {
    return [
      { name: 'hamzakharmouch/PotatoBlight', run: runPotatoBlightYolo },
      { ...general, run: onlyIfCrop(general.run, ['potato']) },
      ...backupsGuarded(['potato']),
    ];
  }

  if (has('mustard', 'সরিষা', 'wheat', 'গম')) {
    return [{ name: 'kumarS81/mustard-wheat-disease-api', run: runMustardWheatApi }];
  }

  // ---- Group 2: crops covered by the general YOLOv8 ----
  if (has('corn', 'maize', 'ভুট্টা')) {
    return [
      ...generalGuarded(['corn', 'maize']).slice(0, 1),
      { name: 'Angga23/Corn-Leaf-Disease-EfficientNet-B0', run: runCornEfficientNet },
      ...backupsGuarded(['corn', 'maize']),
    ];
  }

  const generalYoloCrops: Array<{ match: string[]; labelKeys: string[] }> = [
    { match: ['apple', 'আপেল'], labelKeys: ['apple'] },
    { match: ['bell', 'capsicum', 'ক্যাপসিকাম'], labelKeys: ['bell', 'pepper'] },
    { match: ['blueberry'], labelKeys: ['blueberry'] },
    { match: ['cherry'], labelKeys: ['cherry'] },
    { match: ['grape', 'আঙ্গুর', 'আঙুর'], labelKeys: ['grape'] },
    { match: ['peach'], labelKeys: ['peach'] },
    { match: ['raspberry'], labelKeys: ['raspberry'] },
    { match: ['soy', 'সয়াবিন'], labelKeys: ['soy'] },
    { match: ['squash'], labelKeys: ['squash'] },
    { match: ['strawberry', 'স্ট্রবেরি'], labelKeys: ['strawberry'] },
  ];
  for (const c of generalYoloCrops) {
    if (has(...c.match)) return generalGuarded(c.labelKeys);
  }

  // ---- Group 3: crops with NO YOLO model -> classification models ----
  if (has('mango', 'আম')) {
    return [
      { name: 'waleed385/mango-leaf-disease-detection', run: runMangoConvNeXtV2 },
      { name: 'wirapongc/mango-leaf-diagnosis-v1', run: runMangoEfficientNetBackup },
    ];
  }

  if (has('eggplant', 'brinjal', 'বেগুন')) {
    return [
      { name: 'brinjal-leaf-disease-trained-model-76bv.onrender.com', run: runBrinjalTrainedApi },
      { name: 'raajpakhi123/dr-brinjal-backend', run: runEggplantResNet50 },
      { name: 'Param028/brinjal_update_api', run: runEggplantDenseNetBackup },
    ];
  }

  if (has('banana', 'কলা')) {
    return [
      { name: 'TH120/Banana_Leaf_Disease_Detector', run: runBananaBariFusion },
      { name: 'hema2525/banana_leaf_disease_detector', run: runBananaCnn },
    ];
  }

  if (has('jute', 'পাট')) {
    return [{ name: 'jakariyaa/Jute-Pest-Detection', run: runJutePestDetector }];
  }

  if (has('chili', 'chilli', 'pepper', 'মরিচ')) {
    return [{ name: 'asrk06/chilli_disease_detection', run: runChiliEfficientNetB2 }];
  }

  if (has('cucurbit', 'cucumber', 'gourd', 'শসা', 'লাউ')) {
    return [
      { name: 'cucumber-disease-trained-model.onrender.com', run: runCucumberTrainedApi },
    ];
  }

  // No crop selected -> general multi-crop chain.
  if (cropLower === 'all' || cropLower.trim() === '') {
    return [general, yolos, vit, eigenCam, mobileNet38];
  }

  // Crop with no dedicated model and no YOLO (Citrus, Guava/Papaya ...):
  // classification models only (MobileNetV2 38-class, ViT, ViT + EigenCAM).
  return [mobileNet38, vit, eigenCam];
}

export async function queryCropDiseaseModelRouter(
  imageBuffer: Buffer,
  cropType: string = 'All',
  _plantPart: string = 'all',
  mimeType: string = 'image/jpeg',
  totalBudgetMs: number = 12000
): Promise<DiseaseRouterResult> {
  const cropLower = String(cropType || 'all').toLowerCase();
  const isCustomRenderCrop =
    cropLower.includes('cucurbit') ||
    cropLower.includes('cucumber') ||
    cropLower.includes('gourd') ||
    cropLower.includes('শসা') ||
    cropLower.includes('লাউ') ||
    cropLower.includes('eggplant') ||
    cropLower.includes('brinjal') ||
    cropLower.includes('বেগুন');
  const effectiveBudgetMs = isCustomRenderCrop ? Math.max(totalBudgetMs, 21000) : totalBudgetMs;
  const chain = getModelChainForCrop(cropLower);
  const routerChain: string[] = [];
  const deadline = Date.now() + Math.max(3000, effectiveBudgetMs);

  const runWithDeadline = async (step: { name: string; run: ModelRunner }) => {
    const remaining = deadline - Date.now();
    if (remaining < 1200) return null;
    routerChain.push(step.name);
    try {
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), Math.max(1200, remaining - 250))
      );
      return await Promise.race([
        step.run(imageBuffer, mimeType, cropLower).catch(() => null),
        timeoutPromise,
      ]);
    } catch {
      return null;
    }
  };

  // Launch Primary YOLOv8 (index 0) and Crop Specialist (index 1) concurrently,
  // but NEVER stall waiting 8+ seconds on index 1 once Primary YOLOv8 has succeeded!
  const primaryStep = chain[0];
  const specialistStep = chain[1];
  if (primaryStep && deadline - Date.now() >= 1800) {
    const p0 = runWithDeadline(primaryStep);
    const p1 = specialistStep ? runWithDeadline(specialistStep) : Promise.resolve(null);

    const r0 = await p0;
    let r1: Omit<DiseaseRouterResult, 'routerChain'> | null = null;

    if (r0 && r0.label) {
      // Primary YOLOv8 succeeded; allow a brief grace window for a crop-specific YOLO specialist if applicable
      const graceMs = Math.min(1800, Math.max(0, deadline - Date.now() - 200));
      if (specialistStep && graceMs >= 300) {
        r1 = await Promise.race([
          p1,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), graceMs)),
        ]);
      }
    } else if (specialistStep && deadline - Date.now() >= 1000) {
      r1 = await p1;
    }

    const valid = [r0, r1].filter(
      (r): r is Omit<DiseaseRouterResult, 'routerChain'> => Boolean(r && r.label)
    );

    if (valid.length > 0) {
      // Strictly keep Primary YOLOv8 (bakhil-aissa, r0) as Primary whenever it returns a detection;
      // only use specialist r1 as fallback if r0 returned no detection.
      const chosen = r0 && r0.label ? r0 : valid[0];

      // Only borrow sibling confidence when chosen lacks a real measured confidence score
      if (
        r1 &&
        typeof r1.confidence === 'number' &&
        r1.confidence > 0 &&
        (typeof chosen.confidence !== 'number' || chosen.confidence <= 0)
      ) {
        chosen.confidence = r1.confidence;
      }

      // Borrow annotatedImage or detections from sibling winner if chosen lacked visual overlay
      if (!chosen.annotatedImage) {
        const siblingWithImg = valid.find((r) => Boolean(r.annotatedImage));
        if (siblingWithImg?.annotatedImage) chosen.annotatedImage = siblingWithImg.annotatedImage;
      }
      if (!chosen.detections || chosen.detections.length === 0) {
        const siblingWithDet = valid.find((r) => r.detections && r.detections.length > 0);
        if (siblingWithDet?.detections) chosen.detections = siblingWithDet.detections;
      }

      if (
        !chosen.annotatedImage &&
        (cropLower.includes('tomato') || cropLower.includes('টমেটো')) &&
        deadline - Date.now() >= 3000
      ) {
        const yolov10Img = await fetchTomatoYolov10AnnotatedImage(imageBuffer, mimeType);
        if (yolov10Img) {
          chosen.annotatedImage = yolov10Img;
        }
      }

      return {
        ...chosen,
        routerChain,
      };
    }
  }

  // Sequential backup loop only while sufficient budget remains
  for (const step of chain.slice(2)) {
    if (deadline - Date.now() < 1800) break;
    const result = await runWithDeadline(step);
    if (result && result.label) {
      if (
        !result.annotatedImage &&
        (cropLower.includes('tomato') || cropLower.includes('টমেটো')) &&
        deadline - Date.now() >= 3000
      ) {
        const yolov10Img = await fetchTomatoYolov10AnnotatedImage(imageBuffer, mimeType);
        if (yolov10Img) {
          result.annotatedImage = yolov10Img;
        }
      }
      return {
        ...result,
        routerChain,
      };
    }
  }

  return {
    model: 'AgriVision Neural Cross-Validator',
    modelId: 'local/agri-vision',
    architecture: 'Neural Cross-Validator',
    label: null,
    confidence: undefined,
    topCandidates: [],
    source: 'neural_agri_engine',
    routerChain,
  };
}
