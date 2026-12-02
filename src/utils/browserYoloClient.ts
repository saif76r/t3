import { DiseaseDiagnostic } from '../types';

const YOLO_SPACE_ID = 'bakhil-aissa/Plant_Disease_Detection_using_YOLOv8';
const YOLO_SPACE_BASE = 'https://bakhil-aissa-plant-disease-detection-using-yolov8.hf.space';
const CROP_VIT_SPACE_BASE = 'https://ruougishiki-cropdiseasedetection.hf.space';

export interface BrowserYoloResult {
  model: string;
  modelId: string;
  architecture: string;
  label: string;
  confidence?: number;
  annotatedImage?: string;
}

function cleanLabel(raw: string): string {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/___/g, ' - ')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  const mime = match ? match[1] : 'image/jpeg';
  const b64 = match ? match[2] : dataUrl;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const ext = mime.includes('png') ? 'png' : 'jpg';
  return { blob: new Blob([bytes], { type: mime }), ext };
}

async function runBrowserCropVitConfidence(
  blob: Blob,
  ext: string,
  signal: AbortSignal
): Promise<number | undefined> {
  try {
    const fd = new FormData();
    fd.append('files', blob, `leaf.${ext}`);
    const uploadRes = await fetch(`${CROP_VIT_SPACE_BASE}/gradio_api/upload`, {
      method: 'POST',
      body: fd,
      signal,
    });
    if (!uploadRes.ok) return undefined;
    const paths = (await uploadRes.json()) as string[];
    if (!Array.isArray(paths) || !paths[0]) return undefined;

    const callRes = await fetch(`${CROP_VIT_SPACE_BASE}/gradio_api/call/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [
          {
            path: paths[0],
            orig_name: `leaf.${ext}`,
            mime_type: blob.type || 'image/jpeg',
            meta: { _type: 'gradio.FileData' },
          },
        ],
      }),
      signal,
    });
    if (!callRes.ok) return undefined;
    const callJson = (await callRes.json()) as { event_id?: string };
    if (!callJson?.event_id) return undefined;

    const sseRes = await fetch(
      `${CROP_VIT_SPACE_BASE}/gradio_api/call/predict/${callJson.event_id}`,
      { signal }
    );
    if (!sseRes.ok) return undefined;
    const sseText = await sseRes.text();
    let out: any[] | null = null;
    let lastEvent = '';
    for (const line of sseText.split('\n')) {
      if (line.startsWith('event:')) {
        lastEvent = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        try {
          const parsed = JSON.parse(line.slice(5).trim());
          if (Array.isArray(parsed) && lastEvent === 'complete') {
            out = parsed;
            break;
          }
        } catch {
          // continue
        }
      }
    }
    const rawConf = Number(out?.[1]?.confidences?.[0]?.confidence ?? out?.[1]?.confidence);
    if (!Number.isFinite(rawConf) || rawConf <= 0) return undefined;
    const pct = Math.min(99.9, Math.round((rawConf <= 1.001 ? rawConf * 100 : rawConf) * 10) / 10);
    return pct >= 20 ? pct : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Direct browser-side YOLOv8 inference against Hugging Face Space (CORS-enabled).
 * Used as automatic resilience if the serverless endpoint hits a cold-start timeout
 * or if Hugging Face rate-limits shared Vercel cloud IPs.
 */
export async function runBrowserYolov8(
  imageDataUrl: string,
  timeoutMs = 12000
): Promise<BrowserYoloResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const { blob, ext } = dataUrlToBlob(imageDataUrl);
    const vitConfidencePromise = runBrowserCropVitConfidence(blob, ext, controller.signal);

    const fd = new FormData();
    fd.append('files', blob, `leaf.${ext}`);

    const uploadRes = await fetch(`${YOLO_SPACE_BASE}/gradio_api/upload`, {
      method: 'POST',
      body: fd,
      signal: controller.signal,
    });
    if (!uploadRes.ok) return null;

    const paths = (await uploadRes.json()) as string[];
    if (!Array.isArray(paths) || !paths[0]) return null;

    const callRes = await fetch(`${YOLO_SPACE_BASE}/gradio_api/call/analyze_image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [
          {
            path: paths[0],
            orig_name: `leaf.${ext}`,
            mime_type: blob.type || 'image/jpeg',
            meta: { _type: 'gradio.FileData' },
          },
          0.15,
        ],
      }),
      signal: controller.signal,
    });
    if (!callRes.ok) return null;

    const callJson = (await callRes.json()) as { event_id?: string };
    if (!callJson?.event_id) return null;

    const sseRes = await fetch(
      `${YOLO_SPACE_BASE}/gradio_api/call/analyze_image/${callJson.event_id}`,
      { signal: controller.signal }
    );
    if (!sseRes.ok) return null;

    const sseText = await sseRes.text();
    let out: any[] | null = null;
    let lastEvent = '';
    for (const line of sseText.split('\n')) {
      if (line.startsWith('event:')) {
        lastEvent = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        try {
          const parsed = JSON.parse(line.slice(5).trim());
          if (Array.isArray(parsed) && lastEvent === 'complete') {
            out = parsed;
            break;
          }
        } catch {
          // continue
        }
      }
    }
    if (!out) return null;

    const labels: string[] = [];
    let parsedMdConfidence: number | undefined;
    if (out[1]?.plot) {
      try {
        const plotObj = typeof out[1].plot === 'string' ? JSON.parse(out[1].plot) : out[1].plot;
        const xLabels = plotObj?.data?.[0]?.x;
        if (Array.isArray(xLabels)) {
          for (const lbl of xLabels) {
            if (typeof lbl === 'string' && lbl.trim()) {
              labels.push(cleanLabel(lbl));
            }
          }
        }
      } catch {
        // ignore plot parse error
      }
    }

    if (typeof out[2] === 'string') {
      const md = out[2];
      if (!md.toLowerCase().includes('no plant diseases detected') && !md.toLowerCase().includes('no detections')) {
        const matches = [...md.matchAll(/([A-Za-z][A-Za-z0-9\s\-()]+?)\s*[:\-–]\s*(\d+(?:\.\d+)?)\s*%?/g)];
        for (const m of matches.slice(0, 3)) {
          const lbl = cleanLabel(m[1]);
          if (lbl && !/^(confidence|total|count|image|status|confidence threshold|detections found)$/i.test(lbl)) {
            if (labels.length === 0) labels.push(lbl);
            if (parsedMdConfidence === undefined) {
              const raw = parseFloat(m[2]);
              if (Number.isFinite(raw) && raw > 0) {
                parsedMdConfidence = Math.min(99.9, Math.round((raw <= 1.001 ? raw * 100 : raw) * 10) / 10);
              }
            }
          }
        }
      }
    }

    if (labels.length === 0) return null;

    const vitConfidence = await vitConfidencePromise;
    const confidence = parsedMdConfidence ?? vitConfidence;

    const annotatedUrl =
      typeof out[0]?.url === 'string' && out[0].url.startsWith('http')
        ? out[0].url
        : typeof out[0]?.path === 'string'
        ? `${YOLO_SPACE_BASE}/gradio_api/file=${out[0].path}`
        : undefined;

    return {
      model: `${YOLO_SPACE_ID} (YOLOv8 29-Class)`,
      modelId: YOLO_SPACE_ID,
      architecture: 'YOLOv8',
      label: labels[0],
      confidence,
      annotatedImage: annotatedUrl,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Translate a YOLOv8 label into a Bengali disease name and crop name
 */
export function mapYoloLabelToBn(label: string): {
  diseaseNameBn: string;
  cropDetected: string;
  cropDetectedBn: string;
  isHealthy: boolean;
} {
  const lower = label.toLowerCase();
  const isHealthy =
    lower.includes('healthy') ||
    lower.includes('normal') ||
    (lower.endsWith(' leaf') && !lower.includes('spot') && !lower.includes('blight') && !lower.includes('rust') && !lower.includes('mold') && !lower.includes('rot') && !lower.includes('virus') && !lower.includes('mildew') && !lower.includes('mites'));

  let cropDetected = 'Crop';
  let cropDetectedBn = 'ফসল';
  if (lower.includes('corn') || lower.includes('maize')) {
    cropDetected = 'Corn (Maize)';
    cropDetectedBn = 'ভুট্টা';
  } else if (lower.includes('tomato')) {
    cropDetected = 'Tomato';
    cropDetectedBn = 'টমেটো';
  } else if (lower.includes('potato')) {
    cropDetected = 'Potato';
    cropDetectedBn = 'আলু';
  } else if (lower.includes('rice') || lower.includes('paddy')) {
    cropDetected = 'Rice';
    cropDetectedBn = 'ধান';
  } else if (lower.includes('pepper') || lower.includes('chili')) {
    cropDetected = 'Chili / Pepper';
    cropDetectedBn = 'মরিচ';
  } else if (lower.includes('apple')) {
    cropDetected = 'Apple';
    cropDetectedBn = 'আপেল';
  } else if (lower.includes('grape')) {
    cropDetected = 'Grape';
    cropDetectedBn = 'আঙুর';
  } else if (lower.includes('squash')) {
    cropDetected = 'Squash / Gourd';
    cropDetectedBn = 'কুমড়া / লাউ';
  }

  let diseaseNameBn = `${label} (YOLOv8 শনাক্তকৃত)`;
  if (lower.includes('corn leaf blight')) diseaseNameBn = 'ভুট্টার পাতা ঝলসা রোগ (Leaf Blight)';
  else if (lower.includes('corn gray leaf spot')) diseaseNameBn = 'ভুট্টার ধূসর পাতা দাগ রোগ (Gray Leaf Spot)';
  else if (lower.includes('corn rust')) diseaseNameBn = 'ভুট্টার মরিচা রোগ (Corn Rust)';
  else if (lower.includes('tomato early blight')) diseaseNameBn = 'টমেটোর আগাম ধসা (Early Blight)';
  else if (lower.includes('tomato late blight')) diseaseNameBn = 'টমেটোর নাবি ধসা (Late Blight)';
  else if (lower.includes('tomato septoria')) diseaseNameBn = 'টমেটোর সেপ্টোরিয়া পাতা দাগ রোগ';
  else if (lower.includes('tomato leaf bacterial spot')) diseaseNameBn = 'টমেটোর ব্যাকটেরিয়াল দাগ রোগ';
  else if (lower.includes('tomato leaf mosaic')) diseaseNameBn = 'টমেটোর মোজাইক ভাইরাস রোগ';
  else if (lower.includes('tomato leaf yellow')) diseaseNameBn = 'টমেটোর পাতা হলুদ কোঁকড়ানো ভাইরাস';
  else if (lower.includes('tomato mold')) diseaseNameBn = 'টমেটোর পাতা ছত্রাক (Leaf Mold)';
  else if (lower.includes('spider mites')) diseaseNameBn = 'মাকড় (Spider Mites) আক্রমণ';
  else if (lower.includes('potato leaf early blight')) diseaseNameBn = 'আলুর আগাম ধসা (Early Blight)';
  else if (lower.includes('potato leaf late blight')) diseaseNameBn = 'আলুর নাবি ধসা (Late Blight)';
  else if (lower.includes('powdery mildew')) diseaseNameBn = 'পাউডারি মিলডিউ (সাদা গুঁড়া রোগ)';
  else if (lower.includes('bell_pepper leaf spot') || lower.includes('bell pepper leaf spot')) diseaseNameBn = 'মরিচের পাতা দাগ রোগ';
  else if (lower.includes('blast')) diseaseNameBn = 'ধানের ব্লাস্ট রোগ (Rice Blast)';
  else if (lower.includes('brown spot')) diseaseNameBn = 'বাদামি দাগ রোগ (Brown Spot)';
  else if (isHealthy) diseaseNameBn = `${cropDetectedBn} সম্পূর্ণ সুস্থ ও রোগমুক্ত`;

  return { diseaseNameBn, cropDetected, cropDetectedBn, isHealthy };
}

export function mergeBrowserYoloIntoDiagnostic(
  base: DiseaseDiagnostic,
  yolo: BrowserYoloResult
): DiseaseDiagnostic {
  const mapped = mapYoloLabelToBn(yolo.label);
  const existingGemini = base.aiEngines?.gemini;
  const hasRealGeminiConf =
    Boolean(existingGemini?.model?.startsWith('Google Gemini')) &&
    typeof existingGemini?.confidence === 'number' &&
    existingGemini.confidence > 0;
  const geminiConf = hasRealGeminiConf ? existingGemini!.confidence! : undefined;
  const yoloConf =
    typeof yolo.confidence === 'number' && yolo.confidence > 0 ? yolo.confidence : undefined;

  const ensembleConfidence =
    yoloConf !== undefined && geminiConf !== undefined
      ? Math.round((yoloConf * 0.7 + geminiConf * 0.3) * 10) / 10
      : yoloConf ?? geminiConf;

  return {
    ...base,
    diseaseName: yolo.label,
    diseaseNameBn: mapped.diseaseNameBn,
    cropDetected: mapped.cropDetected !== 'Crop' ? mapped.cropDetected : base.cropDetected,
    cropDetectedBn: mapped.cropDetectedBn !== 'ফসল' ? mapped.cropDetectedBn : base.cropDetectedBn,
    severity: mapped.isHealthy ? 'None' : base.severity === 'None' ? 'Moderate' : base.severity,
    annotatedImage: yolo.annotatedImage || base.annotatedImage,
    aiEngines: {
      mode: existingGemini ? 'dual' : 'huggingface',
      primary: 'yolov8',
      huggingFace: {
        model: yolo.model,
        modelId: yolo.modelId,
        architecture: yolo.architecture,
        label: yolo.label,
        confidence: yoloConf,
        status: 'Primary (YOLOv8 Live)',
      },
      gemini: existingGemini
        ? {
            ...existingGemini,
            status: 'Secondary (Agronomist Verification)',
          }
        : undefined,
      ensembleConfidence,
    },
  };
}
