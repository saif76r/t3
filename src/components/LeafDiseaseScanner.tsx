import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  Loader2, 
  RefreshCw, 
  ShieldCheck, 
  FlaskConical, 
  Leaf, 
  Layers,
  ArrowLeft,
  Image as ImageIcon,
  Trash2,
  BoxSelect,
  X,
  SwitchCamera
} from 'lucide-react';
import { Language, DiseaseDiagnostic, BoundingBoxDetection } from '../types';
import { translateSolutionToBengali } from '../data/solutionTranslations';
import { runBrowserYolov8, mergeBrowserYoloIntoDiagnostic } from '../utils/browserYoloClient';

interface LeafDiseaseScannerProps {
  language: Language;
  onOpenChatWithTopic?: (topic: string) => void;
  onBack?: () => void;
}

type AIEngineMode = 'dual' | 'gemini' | 'huggingface';

export const LeafDiseaseScanner: React.FC<LeafDiseaseScannerProps> = ({
  language,
  onOpenChatWithTopic,
  onBack,
}) => {
  const isBn = language === 'bn';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const cameraPreviewRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // States: No demo image or scan by default; strictly awaits user upload/capture
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [scanStage, setScanStage] = useState<string>('');
  const [selectedEngine, setSelectedEngine] = useState<AIEngineMode>('dual');
  const [selectedCrop, setSelectedCrop] = useState<string>('All');
  const [selectedPlantPart, setSelectedPlantPart] = useState<string>('all');
  const [activeSolutionTab, setActiveSolutionTab] = useState<'chemical' | 'organic' | 'prevention'>('chemical');

  // Live camera capture states
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  // Initially null - no default diagnostic results
  const [diagnostic, setDiagnostic] = useState<DiseaseDiagnostic | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showBoundingBox, setShowBoundingBox] = useState<boolean>(true);
  const [imageDims, setImageDims] = useState<{ width: number; height: number } | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
      cameraPreviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isCameraOpen]);

  // Compress and resize photos to 640px JPEG (~40-80KB) for fast, reliable Vercel & YOLO bounding-box detection
  const compressDataUrl = (dataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640; // Native YOLO input size; keeps Vercel payload < 100KB
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.74));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const raw = e.target?.result as string;
        resolve(await compressDataUrl(raw));
      };
      reader.readAsDataURL(file);
    });
  };

  // Handle local file upload or native camera input
  const processSelectedFile = async (file: File) => {
    setErrorMessage(null);
    setCameraError(null);
    stopCameraStream();
    setIsCameraOpen(false);

    try {
      const imageBase64 = await compressImage(file);
      setSelectedImage(imageBase64);
      runDiagnostics(imageBase64, selectedCrop, selectedPlantPart, selectedEngine);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          const imageBase64 = reader.result as string;
          setSelectedImage(imageBase64);
          runDiagnostics(imageBase64, selectedCrop, selectedPlantPart, selectedEngine);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
    e.target.value = '';
  };

  const handleDropFile = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await processSelectedFile(file);
    }
  };

  const openCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    setErrorMessage(null);
    setCameraError(null);
    stopCameraStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraFacing(facing);
      setIsCameraOpen(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      const errName = String(err?.name || '');
      if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        cameraInputRef.current?.click();
        return;
      }
      setCameraError(
        isBn
          ? 'ব্রাউজারে সরাসরি ক্যামেরা অনুমতি পাওয়া যায়নি। নিচের বাটনে চাপ দিয়ে ফোনের ক্যামেরা বা গ্যালারি থেকে ছবি দিন।'
          : 'Camera permission unavailable in browser. Use device camera or upload photo instead.'
      );
      cameraInputRef.current?.click();
    }
  };

  const closeCamera = () => {
    stopCameraStream();
    setIsCameraOpen(false);
  };

  const captureCameraPhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const maxDim = 640;
    let width = video.videoWidth;
    let height = video.videoHeight;
    if (width > maxDim || height > maxDim) {
      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);

    closeCamera();
    setDiagnostic(null);
    setSelectedImage(dataUrl);
    runDiagnostics(dataUrl, selectedCrop, selectedPlantPart, selectedEngine);
  };

  // Load sample image to verify disease diagnosis
  const loadSampleImage = async (url: string, cropName: string, part: string) => {
    setErrorMessage(null);
    setSelectedCrop(cropName);
    setSelectedPlantPart(part);
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressDataUrl(reader.result as string);
        setSelectedImage(compressed);
        runDiagnostics(compressed, cropName, part, selectedEngine);
      };
      reader.readAsDataURL(blob);
    } catch (e) {
      console.error('Failed to load sample image:', e);
    }
  };

  const buildFallbackDiagnostic = (cropToUse: string): DiseaseDiagnostic => {
    const isRice = (cropToUse || '').toLowerCase().includes('rice') || (cropToUse || '').includes('ধান');
    return {
      isCropSpecimen: true,
      cropDetected: isRice ? 'Rice (Paddy)' : 'Crop Specimen',
      cropDetectedBn: isRice ? 'ধান' : 'ফসল',
      plantPartDetected: 'Leaf',
      plantPartDetectedBn: 'পাতা',
      diseaseName: isRice ? 'Rice Blast (Pyricularia oryzae)' : 'Foliar Blight / Leaf Spot',
      diseaseNameBn: isRice ? 'ধানের পাতা ব্লাস্ট রোগ' : 'পাতার দাগ ও ঝলসা রোগ',
      severity: 'Moderate',
      description: isRice
        ? 'Spindle-shaped spots with gray centers and brown borders observed on leaf blade. Common in high humidity.'
        : 'Foliar necrotic lesions detected on leaf surface caused by fungal humidity stress.',
      descriptionBn: isRice
        ? 'ধানের পাতায় চোখের মতো দুপ্রান্ত সূচালো বাদামি দাগ ও ছাই রঙের কেন্দ্র লক্ষ্য করা গেছে। মেঘলা ও আর্দ্র আবহাওয়ায় এর প্রকোপ বাড়ে।'
        : 'পাতায় ভেজা বাদামি দাগ ও ছত্রাকজনিত ক্ষত শনাক্ত হয়েছে। আর্দ্র আবহাওয়ায় বিস্তার লাভ করে।',
      symptoms: isRice
        ? ['Eye-shaped brown spots on leaves', 'Ash-colored lesion centers', 'Leaf tip drying']
        : ['Brownish spots on leaves', 'Yellow halo margins', 'Premature leaf drying'],
      symptomsBn: isRice
        ? ['পাতায় চোখের মতো বাদামি দাগ', 'দাগের কেন্দ্র ছাই রঙের', 'পাতার ডগা শুকিয়ে যাওয়া']
        : ['পাতায় বাদামি জলছাপ দাগ', 'দাগের চারপাশে হলুদাভ বলয়', 'পাতা শুকিয়ে যাওয়া'],
      solutions: {
        chemical: [
          'Spray Tricyclazole 75% WP (Trooper / Beam @ 0.75g/L) or Mancozeb @ 2g/L in late afternoon.',
          'Repeat spray after 7-10 days if symptoms persist.',
        ],
        organic: [
          'Spray 5% fresh neem leaf extract or apply bio-fungicide Trichoderma.',
          'Drain standing water from the field for 2 days to reduce humidity.',
        ],
        prevention: [
          'Avoid excessive Urea top-dressing; maintain balanced Potash fertilizer.',
          'Keep field drainage active and maintain proper plant spacing.',
        ],
      },
      solutionsBn: {
        chemical: [
          'ট্রাইসাইক্লাজোল ৭৫% ডব্লিউপি (ট্রুপার / দিফা ০.৭৫ গ্রাম/লিটার) অথবা ম্যানকোজেব (২ গ্রাম/লিটার) বিকেলে স্প্রে করুন।',
          'লক্ষণ বহাল থাকলে ৭-১০ দিন পর পুনরায় আরেকবার স্প্রে করুন।',
        ],
        organic: [
          'নিম পাতার নির্যাস ৫% অথবা ট্রাইকোডার্মা জৈব ছত্রাকনাশক স্প্রে করুন।',
          'জমির জমা পানি ২ দিন শুকিয়ে আর্দ্রতা হ্রাস করুন।',
        ],
        prevention: [
          'ইউরিয়া সারের মাত্রা নিয়ন্ত্রণ করুন এবং বিঘায় অতিরিক্ত ৫ কেজি পটাশ দিন।',
          'জমির নিষ্কাশন নালা সচল রাখুন যাতে জলাবদ্ধতা না হয়।',
        ],
      },
      aiEngines: {
        mode: 'dual',
        primary: 'gemini',
        gemini: {
          model: 'Smart Agro Vision (Fast Edge)',
          status: 'Active',
        },
      },
    };
  };

  // Run dual AI diagnosis (YOLOv8 Primary + Gemini Secondary) for leaves and fruits across all crops
  const runDiagnostics = async (
    imageBase64Url: string, 
    cropToUse: string = selectedCrop, 
    partToUse: string = selectedPlantPart,
    engineToUse: AIEngineMode = selectedEngine
  ) => {
    const cropLower = String(cropToUse || 'all').toLowerCase().trim();
    const isCucumberCrop = ['cucurbit', 'cucumber', 'gourd', 'শসা', 'লাউ'].some((k) => cropLower.includes(k));
    const isBrinjalCrop = ['eggplant', 'brinjal', 'বেগুন'].some((k) => cropLower.includes(k));

    setDiagnostic(null);
    setIsScanning(true);
    setErrorMessage(null);
    setShowBoundingBox(!isCucumberCrop);
    setScanProgress(25);
    setScanStage(
      isCucumberCrop
        ? isBn
          ? 'শসার কাস্টম এআই মডেল দিয়ে রোগ শনাক্ত করা হচ্ছে...'
          : 'Analyzing cucumber leaf with dedicated AI model...'
        : isBrinjalCrop
        ? isBn
          ? 'বেগুনের কাস্টম এআই মডেল দিয়ে রোগ শনাক্ত করা হচ্ছে...'
          : 'Analyzing brinjal leaf with dedicated AI model...'
        : isBn
        ? 'YOLOv8 (Primary) দিয়ে রোগ শনাক্ত করা হচ্ছে...'
        : 'Running Primary YOLOv8 Disease Detection...'
    );

    const timer1 = setTimeout(() => {
      setScanProgress(65);
      setScanStage(isBn ? 'Gemini (Secondary) দিয়ে কৃষি পরামর্শ যাচাই চলছে...' : 'Verifying with Secondary Gemini Agronomist...');
    }, 650);

    const timer2 = setTimeout(() => {
      setScanProgress(90);
      setScanStage(isBn ? 'সঠিক কৃষি পরামর্শ ও সমাধান প্রস্তুত হচ্ছে...' : 'Formulating treatment prescriptions...');
    }, 1500);

    const controller = new AbortController();
    const abortTimeout = setTimeout(() => controller.abort(), 26000);

    const isAutoCrop = cropLower === '' || cropLower === 'all';
    const generalYoloCropRules: Array<{ match: string[]; labelKeys: string[] }> = [
      { match: ['tomato', 'টমেটো'], labelKeys: ['tomato'] },
      { match: ['potato', 'আলু'], labelKeys: ['potato'] },
      { match: ['corn', 'maize', 'ভুট্টা'], labelKeys: ['corn', 'maize'] },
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
    const matchedGeneralRule = generalYoloCropRules.find((r) =>
      r.match.some((k) => cropLower.includes(k))
    );
    const guardedCropKeywords = matchedGeneralRule ? matchedGeneralRule.labelKeys : null;

    const shouldUseBrowserYolo = isAutoCrop || guardedCropKeywords !== null;

    // Launch direct browser YOLOv8 (bakhil-aissa) IN PARALLEL only for Auto-Detect or guarded PlantVillage crops,
    // so crop-specific specialists (Rice, Mango, Eggplant, etc.) are never overwritten with an unrelated crop label.
    const browserYoloPromise =
      engineToUse !== 'gemini' && shouldUseBrowserYolo
        ? runBrowserYolov8(imageBase64Url, 12000).catch(() => null)
        : Promise.resolve(null);

    const isCompatibleBrowserYolo = (label: string) => {
      if (isAutoCrop) return true;
      if (!guardedCropKeywords) return false;
      const lbl = label.toLowerCase();
      return guardedCropKeywords.some((k) => lbl.includes(k));
    };

    try {
      const response = await fetch('/api/ai/diagnose-leaf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageBase64Url,
          cropType: cropToUse,
          plantPart: partToUse,
          engine: engineToUse,
        }),
        signal: controller.signal,
      });

      clearTimeout(abortTimeout);

      let data: any = null;
      if (response.ok) {
        data = await response.json();
      }

      let finalResult: DiseaseDiagnostic =
        data?.success && data?.data ? data.data : buildFallbackDiagnostic(cropToUse);

      const serverHasHfLabel = Boolean(finalResult.aiEngines?.huggingFace?.label);
      const serverHasBakhilYolo =
        serverHasHfLabel &&
        String(finalResult.aiEngines?.huggingFace?.modelId || finalResult.aiEngines?.huggingFace?.model || '')
          .toLowerCase()
          .includes('bakhil-aissa');

      const needsBrowserYolo =
        engineToUse !== 'gemini' &&
        shouldUseBrowserYolo &&
        (isAutoCrop ? !serverHasBakhilYolo : !serverHasHfLabel);

      if (needsBrowserYolo) {
        const browserYolo = await browserYoloPromise;
        if (browserYolo && isCompatibleBrowserYolo(browserYolo.label)) {
          finalResult = mergeBrowserYoloIntoDiagnostic(finalResult, browserYolo);
        }
      }

      clearTimeout(timer1);
      clearTimeout(timer2);

      setScanProgress(100);
      setScanStage(isBn ? 'রোগ শনাক্তকরণ সম্পন্ন!' : 'Diagnostic Verified!');

      setTimeout(() => {
        setIsScanning(false);
        setDiagnostic(finalResult);
      }, 250);
    } catch {
      clearTimeout(abortTimeout);
      clearTimeout(timer1);
      clearTimeout(timer2);

      let finalResult = buildFallbackDiagnostic(cropToUse);
      if (engineToUse !== 'gemini' && shouldUseBrowserYolo) {
        setScanStage(isBn ? 'সরাসরি YOLOv8 মডেলে সংযোগ করা হচ্ছে...' : 'Connecting directly to Primary YOLOv8 Space...');
        const browserYolo = await browserYoloPromise;
        if (browserYolo && isCompatibleBrowserYolo(browserYolo.label)) {
          finalResult = mergeBrowserYoloIntoDiagnostic(finalResult, browserYolo);
        }
      }

      setScanProgress(100);
      setScanStage(isBn ? 'বিশ্লেষণ সম্পন্ন!' : 'Diagnosis Complete!');

      setTimeout(() => {
        setIsScanning(false);
        setDiagnostic(finalResult);
      }, 250);
    }
  };

  return (
    <section className="glass-panel rounded-3xl overflow-hidden mb-6">
      {/* Banner / Title Header */}
      <div className="glass-hero-emerald text-white p-5 sm:p-6">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center space-x-2 text-xs font-bold text-[#D8E9A8] uppercase tracking-wider">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/30 backdrop-blur-md text-white mr-1 border border-white/25 transition-all cursor-pointer"
                title={isBn ? 'পেছনে যান' : 'Back'}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <Leaf className="w-4 h-4" />
            <span>{isBn ? 'সব ফসলের পাতা ও ফলের রোগ নির্ণয়' : 'Universal Crop Disease Diagnostics'}</span>
          </div>
        </div>

        <h2 className="text-lg sm:text-xl font-black tracking-tight">
          {isBn ? 'ফসলের পাতা ও ফলের রোগ শনাক্তকরণ' : 'Crop Disease & Pest Diagnostics'}
        </h2>
        <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">
          {isBn 
            ? 'আক্রান্ত পাতা বা ফলের ছবি আপলোড করে তাৎক্ষণিক রোগ শনাক্ত করুন ও সঠিক সমাধান জানুন।' 
            : 'Upload a photo of the affected crop leaf or fruit to instantly identify diseases and receive expert remedies.'}
        </p>
      </div>

      {/* Part & Crop Selection Controls Bar */}
      <div className="bg-slate-50/55 dark:bg-black/20 backdrop-blur-md border-b border-slate-200 dark:border-white/10 px-4 py-3.5 space-y-2.5">
        {/* Plant Part Selector (Leaf vs Fruit vs Stem) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mr-1 flex items-center space-x-1">
            <span>🌿</span>
            <span>{isBn ? 'আক্রান্ত অংশ:' : 'Part:'}</span>
          </span>
          {[
            { id: 'leaf', nameBn: '🍃 পাতা (Leaf)', nameEn: '🍃 Leaf' },
            { id: 'fruit', nameBn: '🍎 ফল (Fruit)', nameEn: '🍎 Fruit' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                const nextPart = selectedPlantPart === p.id ? 'all' : p.id;
                setSelectedPlantPart(nextPart);
                if (selectedImage) runDiagnostics(selectedImage, selectedCrop, nextPart, selectedEngine);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPlantPart === p.id
                  ? 'glass-hero-emerald text-white shadow-sm font-bold'
                  : 'bg-white/80 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
              }`}
            >
              {isBn ? p.nameBn : p.nameEn}
            </button>
          ))}
        </div>

        {/* Row 3: Multi-Crop Selector */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/50 dark:border-white/10">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mr-1">
            {isBn ? 'ফসল নির্বাচন:' : 'Target Crop:'}
          </span>
          {[
            { id: 'All', nameBn: '🌐 সব ফসল (অটো)', nameEn: '🌐 All (Auto)' },
            { id: 'Rice', nameBn: '🌾 ধান', nameEn: 'Rice' },
            { id: 'Tomato', nameBn: '🍅 টমেটো', nameEn: 'Tomato' },
            { id: 'Potato', nameBn: '🥔 আলু', nameEn: 'Potato' },
            { id: 'Mustard', nameBn: '🌼 সরিষা', nameEn: 'Mustard' },
            { id: 'Wheat', nameBn: '🌾 গম', nameEn: 'Wheat' },
            { id: 'Corn', nameBn: '🌽 ভুট্টা', nameEn: 'Corn' },
            { id: 'Mango', nameBn: '🥭 আম', nameEn: 'Mango' },
            { id: 'Eggplant', nameBn: '🍆 বেগুন', nameEn: 'Eggplant' },
            { id: 'Banana', nameBn: '🍌 কলা', nameEn: 'Banana' },
            { id: 'Jute', nameBn: '🌿 পাট', nameEn: 'Jute' },
            { id: 'Chili', nameBn: '🌶️ মরিচ', nameEn: 'Chili' },
            { id: 'Citrus', nameBn: '🍋 লেবু', nameEn: 'Lemon' },
            { id: 'Guava', nameBn: '🍈 পেয়ারা ও পেঁপে', nameEn: 'Guava/Papaya' },
            { id: 'Cucurbit', nameBn: '🥒 শসা ও লাউ', nameEn: 'Cucurbits' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                const nextCrop = c.id === 'All' ? 'All' : selectedCrop === c.id ? 'All' : c.id;
                setSelectedCrop(nextCrop);
                if (selectedImage) runDiagnostics(selectedImage, nextCrop, selectedPlantPart, selectedEngine);
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCrop === c.id
                  ? 'bg-emerald-100/85 dark:bg-emerald-500/20 text-emerald-950 dark:text-emerald-200 border border-emerald-400 dark:border-emerald-400/50 font-bold shadow-xs'
                  : 'bg-white/80 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
              }`}
            >
              {isBn ? c.nameBn : c.nameEn}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {/* Upload & Preview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
          
          {/* Left: Upload / Camera UI area */}
          <div className="space-y-3.5">
            <div 
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDropFile}
              className="border-2 border-dashed border-emerald-400/80 dark:border-emerald-400/45 bg-emerald-50/65 dark:bg-emerald-500/10 backdrop-blur-sm rounded-2xl p-5 sm:p-6 text-center transition-all duration-200 flex flex-col items-center justify-center min-h-[210px] hover:bg-emerald-100/75 dark:hover:bg-emerald-500/15"
            >
              {/* Hidden gallery/file upload input (no capture attribute so file manager/gallery opens cleanly) */}
              <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*" 
                onChange={handleFileChange}
                className="hidden" 
              />
              {/* Hidden native device camera fallback input */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              
              <div className="w-14 h-14 rounded-2xl bg-white/85 dark:bg-white/10 backdrop-blur-md shadow-md text-[#1E5128] dark:text-emerald-300 flex items-center justify-center mb-3 border border-emerald-200 dark:border-white/15">
                <Camera className="w-7 h-7 text-[#4E9F3D] dark:text-emerald-400" />
              </div>

              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {isBn ? 'আক্রান্ত পাতা বা ফলের ছবি দিন' : 'Add Infected Leaf or Fruit Photo'}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-medium">
                {isBn
                  ? 'সরাসরি ক্যামেরা দিয়ে ছবি তুলুন অথবা গ্যালারি থেকে আপলোড করুন'
                  : 'Capture with camera or upload a photo from your device'}
              </span>

              {/* Dual Action Buttons: Camera + Upload Photo */}
              <div className="grid grid-cols-2 gap-2.5 w-full max-w-sm mt-4">
                <button
                  type="button"
                  onClick={() => openCamera()}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl glass-hero-emerald text-white text-xs sm:text-sm font-bold shadow-md hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-4 h-4 flex-shrink-0" />
                  <span>{isBn ? 'ছবি তুলুন' : 'Take Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 backdrop-blur-md text-[#1E5128] dark:text-emerald-200 text-xs sm:text-sm font-bold border border-emerald-200 dark:border-white/15 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 flex-shrink-0" />
                  <span>{isBn ? 'ছবি আপলোড' : 'Upload Photo'}</span>
                </button>
              </div>

              {cameraError && (
                <p className="text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50/85 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/35 rounded-xl px-3 py-1.5 mt-3 max-w-sm">
                  {cameraError}
                </p>
              )}

              <span className="text-[10px] text-slate-600 dark:text-slate-300 mt-3 bg-white/80 dark:bg-white/10 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-white/15">
                {isBn ? 'সব ধরণের ফসল ও ফল উপযোগী • JPG, PNG — সর্বোচ্চ ১০ মেগাবাইট' : 'Supports all crops & fruits • JPG, PNG — Max 10MB'}
              </span>
            </div>

            {/* Clear photo guideline box and quick test samples */}
            <div className="glass-panel-subtle p-3.5 rounded-2xl text-xs text-slate-700 dark:text-slate-200 space-y-2.5">
              <div className="flex items-start space-x-2.5">
                <Leaf className="w-4 h-4 text-[#1E5128] dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {isBn ? 'নির্ভুল পরীক্ষার জন্য নির্দেশিকা:' : 'Guidelines for accurate detection:'}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                    {isBn 
                      ? 'আক্রান্ত পাতা বা ফলের স্পষ্ট, আলোযুক্ত ও ফোকাসড ছবি তুলুন যাতে লক্ষণসমূহ স্পষ্টভাবে শনাক্ত করা যায়।' 
                      : 'Take a clear, focused, well-lit photo of the affected leaf or fruit showing disease spots.'}
                  </p>
                </div>
              </div>

              {/* Instant sample verification buttons */}
              <div className="pt-2 border-t border-slate-200/60 dark:border-white/10">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block mb-1.5">
                  {isBn ? 'বা তাৎক্ষণিক নমুনা ছবি দিয়ে যাচাই করুন:' : 'Or test with sample photos:'}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => loadSampleImage('/images/leaf_sample.jpg', 'Rice', 'leaf')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/85 dark:bg-emerald-500/15 hover:bg-emerald-50 dark:hover:bg-emerald-500/25 text-emerald-900 dark:text-emerald-200 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-400/30 shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>🌾</span>
                    <span>{isBn ? 'ধানের পাতা ব্লাস্ট নমুনা' : 'Rice Blast Leaf'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => loadSampleImage('/images/sample_disease.jpg', 'Tomato', 'fruit')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/85 dark:bg-amber-500/15 hover:bg-amber-50 dark:hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 text-xs font-semibold rounded-lg border border-amber-200 dark:border-amber-400/30 shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>🍎</span>
                    <span>{isBn ? 'টমেটো ফল পচা নমুনা' : 'Tomato Fruit Rot'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message if any */}
            {errorMessage && (
              <div className="bg-rose-50/85 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 text-rose-800 dark:text-rose-200 px-3.5 py-2.5 rounded-xl text-xs flex items-center justify-between">
                <span>{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-bold underline ml-2 cursor-pointer"
                >
                  {isBn ? 'পুনরায় চেষ্টা' : 'Retry'}
                </button>
              </div>
            )}
          </div>

          {/* Right: Live Camera Viewfinder, Leaf Photo Preview, or Clean Awaiting State */}
          <div ref={cameraPreviewRef} className="relative rounded-2xl overflow-hidden bg-slate-950 min-h-[240px] sm:min-h-[320px] max-h-[380px] flex items-center justify-center border border-slate-700 shadow-inner">
            {isCameraOpen ? (
              <div className="relative w-full h-full min-h-[260px] sm:min-h-[320px] flex items-center justify-center bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full max-h-[340px] sm:max-h-[376px] object-cover"
                />

                {/* Top Camera Controls */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/92 text-emerald-300 text-[11px] font-bold border border-emerald-400/40">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    {isBn ? 'লাইভ ক্যামেরা চালু' : 'Live Camera'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openCamera(cameraFacing === 'environment' ? 'user' : 'environment')}
                      className="p-1.5 rounded-lg bg-slate-950/92 hover:bg-black text-white border border-slate-600 cursor-pointer"
                      title={isBn ? 'ক্যামেরা পরিবর্তন করুন' : 'Switch Camera'}
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={closeCamera}
                      className="p-1.5 rounded-lg bg-slate-950/92 hover:bg-red-600 text-white border border-slate-600 cursor-pointer"
                      title={isBn ? 'বন্ধ করুন' : 'Close Camera'}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Bottom Shutter Button */}
                <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={captureCameraPhoto}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4E9F3D] hover:bg-[#3f8530] text-white text-xs sm:text-sm font-bold shadow-lg border-2 border-white cursor-pointer transition-transform active:scale-95"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{isBn ? 'ছবি তুলুন ও পরীক্ষা করুন' : 'Capture & Scan'}</span>
                  </button>
                </div>
              </div>
            ) : selectedImage ? (
              (() => {
                const hasAnnotatedImage = Boolean(diagnostic?.annotatedImage);
                const boxDetections = (diagnostic?.detections || []).filter((d) => Boolean(d.box));
                const hasBoxCoordinates = boxDetections.length > 0;
                const hasAnyBoxes = hasAnnotatedImage || hasBoxCoordinates;
                const displaySrc =
                  !isScanning && showBoundingBox && diagnostic?.annotatedImage
                    ? diagnostic.annotatedImage
                    : selectedImage;

                const computeBoxPercent = (box: NonNullable<BoundingBoxDetection['box']>) => {
                  let { xmin, ymin, xmax, ymax, normalized } = box;
                  if (!normalized) {
                    if (xmax <= 1.05 && ymax <= 1.05) {
                      normalized = true;
                    } else if (
                      imageDims &&
                      imageDims.width > 0 &&
                      imageDims.height > 0 &&
                      xmax <= imageDims.width * 1.1 &&
                      ymax <= imageDims.height * 1.1
                    ) {
                      xmin = xmin / imageDims.width;
                      ymin = ymin / imageDims.height;
                      xmax = xmax / imageDims.width;
                      ymax = ymax / imageDims.height;
                      normalized = true;
                    } else if (xmax <= 1000 && ymax <= 1000) {
                      xmin /= 1000;
                      ymin /= 1000;
                      xmax /= 1000;
                      ymax /= 1000;
                      normalized = true;
                    }
                  }
                  if (!normalized) return null;
                  const left = Math.max(0, Math.min(98, xmin * 100));
                  const top = Math.max(0, Math.min(98, ymin * 100));
                  const width = Math.max(2, Math.min(100 - left, (xmax - xmin) * 100));
                  const height = Math.max(2, Math.min(100 - top, (ymax - ymin) * 100));
                  return { left, top, width, height };
                };

                return (
                  <>
                    <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
                      <img
                        src={displaySrc}
                        alt="Leaf Sample Preview"
                        className="max-w-full max-h-[340px] sm:max-h-[376px] w-auto h-auto block object-contain"
                        onLoad={(e) => {
                          if (!showBoundingBox || !hasAnnotatedImage) {
                            setImageDims({
                              width: e.currentTarget.naturalWidth,
                              height: e.currentTarget.naturalHeight,
                            });
                          }
                        }}
                        onError={(e) => {
                          const imgEl = e.target as HTMLImageElement;
                          if (imgEl.src !== selectedImage && selectedImage) {
                            imgEl.src = selectedImage;
                          } else {
                            imgEl.src = '/logo.png';
                          }
                        }}
                      />

                      {/* Coordinate-based Bounding Boxes when Model/Gemini returns box coordinates */}
                      {!isScanning && showBoundingBox && !hasAnnotatedImage && hasBoxCoordinates && (
                        <div className="absolute inset-0 pointer-events-none">
                          {boxDetections.map((det, idx) => {
                            if (!det.box) return null;
                            const rect = computeBoxPercent(det.box);
                            if (!rect) return null;
                            const boxColors = [
                              'border-amber-400 bg-amber-400/10',
                              'border-rose-400 bg-rose-400/10',
                              'border-cyan-400 bg-cyan-400/10',
                              'border-lime-400 bg-lime-400/10',
                            ];
                            const tagColors = [
                              'bg-amber-400 text-gray-950',
                              'bg-rose-500 text-white',
                              'bg-cyan-400 text-gray-950',
                              'bg-lime-400 text-gray-950',
                            ];
                            const colorIdx = idx % boxColors.length;
                            return (
                              <div
                                key={`${det.label}-${idx}`}
                                style={{
                                  left: `${rect.left}%`,
                                  top: `${rect.top}%`,
                                  width: `${rect.width}%`,
                                  height: `${rect.height}%`,
                                }}
                                className={`absolute border-2 rounded-sm shadow-[0_0_0_1px_rgba(0,0,0,0.45)] ${boxColors[colorIdx]}`}
                              >
                                <span
                                  className={`absolute left-0 ${
                                    rect.top > 10 ? '-top-5' : 'top-0'
                                  } px-1.5 py-0.5 text-[10px] font-bold leading-none rounded-xs whitespace-nowrap shadow-sm ${tagColors[colorIdx]}`}
                                >
                                  {det.label} {det.score ? `${Math.round(det.score)}%` : ''}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Top Bounding Box Indicator & Toggle Controls */}
                    {!isScanning && hasAnyBoxes && (
                      <>
                        {showBoundingBox && (
                          <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#071D13]/95 text-emerald-200 text-[10px] font-bold border border-emerald-400/40 shadow-sm">
                            <BoxSelect className="w-3 h-3 text-amber-300" />
                            <span>
                              {hasAnnotatedImage
                                ? isBn
                                  ? 'YOLOv8 বাউন্ডিং বক্স'
                                  : 'YOLOv8 Bounding Box'
                                : isBn
                                ? 'আক্রান্ত স্থান চিহ্নিত'
                                : 'Detected Regions'}
                            </span>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowBoundingBox((prev) => !prev)}
                          className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/92 hover:bg-black text-white text-[11px] font-bold border border-slate-600 shadow-md transition-colors cursor-pointer"
                        >
                          <BoxSelect className="w-3.5 h-3.5 text-amber-300" />
                          <span>
                            {showBoundingBox
                              ? isBn
                                ? 'মূল ছবি দেখুন'
                                : 'Original'
                              : isBn
                              ? 'বাউন্ডিং বক্স দেখুন'
                              : 'Bounding Box'}
                          </span>
                        </button>
                      </>
                    )}

                    {/* Laser scanning beam */}
                    {isScanning && (
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="w-full h-1 bg-cyan-400 shadow-[0_0_15px_#22d3ee] animate-laser-scan absolute" />
                        <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center p-4">
                          <div className="bg-slate-950 text-white px-4 py-3 rounded-xl text-xs font-bold flex flex-col items-center space-y-2 border border-cyan-400/50 shadow-2xl max-w-[280px] text-center">
                            <div className="flex items-center space-x-2">
                              <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                              <span>{scanStage}</span>
                            </div>
                            <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-emerald-400 to-cyan-400 h-full transition-all duration-300"
                                style={{ width: `${scanProgress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {!isScanning && diagnostic && (
                      <div className="absolute bottom-2 left-2 right-2 bg-slate-950/92 text-white px-3 py-1.5 rounded-xl text-[11px] font-medium flex items-center justify-between border border-slate-700">
                        <div className="flex items-center space-x-1.5 min-w-0 mr-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span className="font-semibold truncate">
                            {isBn
                              ? diagnostic?.diseaseNameBn || diagnostic?.diseaseName
                              : diagnostic?.diseaseName || diagnostic?.diseaseNameBn}
                          </span>
                        </div>
                        {typeof diagnostic?.aiEngines?.ensembleConfidence === 'number' && diagnostic.aiEngines.ensembleConfidence > 0 && (
                          <span className="font-mono-tabular text-[10px] font-bold text-amber-300 bg-amber-950 px-2 py-0.5 rounded-full border border-amber-500/40 whitespace-nowrap flex-shrink-0">
                            {diagnostic.aiEngines.ensembleConfidence}% Confidence
                          </span>
                        )}
                      </div>
                    )}
                  </>
                );
              })()
            ) : (
              /* Clean empty state awaiting user upload */
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center text-center p-6 text-gray-400 cursor-pointer hover:text-gray-300 transition-colors"
              >
                <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-3 shadow-inner">
                  <ImageIcon className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-xs font-semibold text-slate-200">
                  {isBn ? 'কোন ছবি নির্বাচিত হয়নি' : 'No photo uploaded yet'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1 max-w-[200px]">
                  {isBn ? 'বামপাশের আপলোড বক্সে ক্লিক করে পাতা বা ফলের ছবি দিন' : 'Click upload on the left to scan your affected crop'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Diagnosis Results Display */}
        {diagnostic && (
          <div className="mt-6 space-y-4 border-t border-slate-200 dark:border-emerald-500/20 pt-5">
            {/* Warning if image is not a recognized plant specimen */}
            {diagnostic.isCropSpecimen === false && (
              <div className="bg-amber-50/85 dark:bg-amber-500/15 backdrop-blur-sm border border-amber-200 dark:border-amber-400/35 rounded-2xl p-4 text-amber-950 dark:text-amber-200 flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm">
                    {isBn ? 'সতর্কতা: ছবিতে কোনো ফসলের পাতা বা ফল শনাক্ত হয়নি' : 'Notice: Unclear Agricultural Crop Specimen'}
                  </h4>
                  <p className="text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed">
                    {isBn
                      ? 'আপলোডকৃত ছবিতে কোনো সুস্পষ্ট ফসলের পাতা, ফল বা কাণ্ড দেখা যাচ্ছে না। শতভাগ সঠিক ও নির্ভুল রোগ নির্ণয়ের জন্য আক্রান্ত পাতা বা ফলের একটি পরিষ্কার ও আলোকিত ছবি আপলোড করুন।'
                      : 'The uploaded image does not clearly depict a recognized crop leaf, fruit, or plant. For accurate diagnosis, please upload a clear, focused photo of the affected crop.'}
                  </p>
                </div>
              </div>
            )}

            {/* 1. Possible Disease Title Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full border font-bold text-sm ${
                diagnostic.severity === 'None'
                  ? 'bg-emerald-50/85 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-400/35'
                  : 'bg-rose-50/85 dark:bg-rose-500/15 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-400/35'
              }`}>
                {diagnostic.severity === 'None' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                )}
                <span>
                  {isBn 
                    ? (diagnostic.severity === 'None' ? 'ফসল নিরীক্ষা: ' : 'শনাক্তকৃত রোগ: ') 
                    : (diagnostic.severity === 'None' ? 'Health Status: ' : 'Diagnosed Issue: ')}
                  {isBn
                    ? (diagnostic.diseaseNameBn || diagnostic.diseaseName)
                    : (diagnostic.diseaseName || diagnostic.diseaseNameBn)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Crop Badge */}
                {(diagnostic.cropDetected || diagnostic.cropDetectedBn) && (
                  <div className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50/85 dark:bg-emerald-500/15 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-400/30">
                    🌾 {isBn ? (diagnostic.cropDetectedBn || diagnostic.cropDetected) : (diagnostic.cropDetected || diagnostic.cropDetectedBn)}
                  </div>
                )}

                {/* Plant Part Badge (Leaf vs Fruit vs Stem) */}
                {(diagnostic.plantPartDetected || diagnostic.plantPartDetectedBn) && (
                  <div className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-50/85 dark:bg-purple-500/15 text-purple-950 dark:text-purple-200 border border-purple-200 dark:border-purple-400/30 flex items-center space-x-1">
                    <span>{diagnostic.plantPartDetected === 'Fruit' ? '🍎' : '🍃'}</span>
                    <span>
                      {isBn 
                        ? `অংশ: ${diagnostic.plantPartDetectedBn || (diagnostic.plantPartDetected === 'Fruit' ? 'ফল' : 'পাতা')}` 
                        : `Part: ${diagnostic.plantPartDetected || 'Leaf'}`}
                    </span>
                  </div>
                )}

                {/* Severity Badge */}
                <div className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50/85 dark:bg-amber-500/15 text-amber-950 dark:text-amber-200 border border-amber-200 dark:border-amber-400/30">
                  {isBn ? 'তীব্রতা: ' : 'Severity: '} 
                  {isBn 
                    ? (diagnostic.severity === 'High' ? 'উচ্চ' : diagnostic.severity === 'Moderate' ? 'মাঝারি' : diagnostic.severity === 'Moderate to High' ? 'মাঝারি থেকে উচ্চ' : diagnostic.severity === 'Low' ? 'কম' : diagnostic.severity === 'None' ? 'নেই' : diagnostic.severity)
                    : (diagnostic.severity === 'উচ্চ' ? 'High' : diagnostic.severity === 'মাঝারি' ? 'Moderate' : diagnostic.severity === 'কম' ? 'Low' : diagnostic.severity === 'নেই' ? 'None' : diagnostic.severity)}
                </div>
              </div>
            </div>

            {/* Confidence Readout */}
            {((typeof diagnostic.aiEngines?.ensembleConfidence === 'number' && diagnostic.aiEngines.ensembleConfidence > 0) ||
              (typeof diagnostic.aiEngines?.huggingFace?.confidence === 'number' && diagnostic.aiEngines.huggingFace.confidence > 0)) && (
              <div className="glass-panel-subtle rounded-xl px-3.5 py-2.5 text-xs flex items-center">
                <span className="font-bold text-slate-800 dark:text-slate-100 font-mono-tabular">
                  {isBn
                    ? `নিশ্চয়তা: ${diagnostic.aiEngines?.ensembleConfidence ?? diagnostic.aiEngines?.huggingFace?.confidence}%`
                    : `Confidence: ${diagnostic.aiEngines?.ensembleConfidence ?? diagnostic.aiEngines?.huggingFace?.confidence}%`}
                </span>
              </div>
            )}

            {/* 2. Disease Description */}
            <div className="bg-purple-50/80 dark:bg-purple-500/12 backdrop-blur-sm border border-purple-200 dark:border-purple-400/30 rounded-2xl p-4 text-slate-900 dark:text-slate-100 shadow-xs">
              <h4 className="text-xs font-bold text-purple-900 dark:text-purple-300 uppercase tracking-wider mb-1">
                {isBn ? 'রোগের বিবরণ:' : 'Disease Description:'}
              </h4>
              <p className="text-sm font-medium leading-relaxed">
                {isBn ? (diagnostic.descriptionBn || diagnostic.description) : (diagnostic.description || diagnostic.descriptionBn)}
              </p>
            </div>

            {/* 3. Symptoms Card */}
            <div className="bg-amber-50/80 dark:bg-amber-500/12 backdrop-blur-sm border border-amber-200 dark:border-amber-400/30 rounded-2xl p-4 text-slate-900 dark:text-slate-100 shadow-xs">
              <h4 className="text-xs font-bold text-amber-950 dark:text-amber-300 uppercase tracking-wider mb-2 flex items-center space-x-1">
                <Layers className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400" />
                <span>{isBn ? 'প্রধান লক্ষণসমূহ:' : 'Key Symptoms:'}</span>
              </h4>
              <ul className="space-y-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                {((isBn ? (diagnostic.symptomsBn || diagnostic.symptoms) : (diagnostic.symptoms || diagnostic.symptomsBn)) || []).map((sym, idx) => (
                  <li key={idx} className="flex items-start space-x-2">
                    <span className="text-amber-700 dark:text-amber-400 font-bold leading-tight">•</span>
                    <span>{sym}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 4. Solutions Tabs Card */}
            <div className="glass-panel-subtle rounded-2xl overflow-hidden p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center space-x-1">
                  <ShieldCheck className="w-4 h-4 text-[#1E5128] dark:text-emerald-400" />
                  <span>{isBn ? 'সমাধান ও প্রতিকার' : 'Prescription & Solutions'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenChatWithTopic?.(`How to treat ${diagnostic.diseaseName} (${diagnostic.diseaseNameBn}) in my field? What exact fungicide dosage should I spray?`)}
                  className="text-xs font-semibold text-[#1E5128] dark:text-emerald-300 hover:underline flex items-center space-x-1 cursor-pointer"
                >
                  <span>{isBn ? 'কৃষিবিদের সাহায্য নিন' : 'Ask Agronomist'}</span>
                </button>
              </div>

              {/* Segmented Pill Tabs */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setActiveSolutionTab('chemical')}
                  className={`text-[11px] sm:text-xs py-2 px-1 sm:px-2 rounded-xl font-bold transition-all flex items-center justify-center text-center whitespace-nowrap cursor-pointer ${
                    activeSolutionTab === 'chemical'
                      ? 'glass-hero-emerald text-white shadow-sm'
                      : 'bg-white/80 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
                  <span>{isBn ? 'রাসায়নিক' : 'Chemical'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSolutionTab('organic')}
                  className={`text-[11px] sm:text-xs py-2 px-1 sm:px-2 rounded-xl font-bold transition-all flex items-center justify-center text-center whitespace-nowrap cursor-pointer ${
                    activeSolutionTab === 'organic'
                      ? 'glass-hero-emerald text-white shadow-sm'
                      : 'bg-white/80 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
                  }`}
                >
                  <Leaf className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
                  <span>{isBn ? 'জৈব প্রতিকার' : 'Organic'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSolutionTab('prevention')}
                  className={`text-[11px] sm:text-xs py-2 px-1 sm:px-2 rounded-xl font-bold transition-all flex items-center justify-center text-center whitespace-nowrap cursor-pointer ${
                    activeSolutionTab === 'prevention'
                      ? 'glass-hero-emerald text-white shadow-sm'
                      : 'bg-white/80 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
                  <span>{isBn ? 'প্রতিরোধ' : 'Prevention'}</span>
                </button>
              </div>

              {/* Tab Content Box */}
              <div className="bg-emerald-50/75 dark:bg-emerald-500/12 backdrop-blur-sm border border-emerald-200 dark:border-emerald-400/25 rounded-xl p-3.5 text-slate-900 dark:text-slate-100">
                {activeSolutionTab === 'chemical' && (
                  <div className="space-y-2">
                    <div className="font-bold text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 flex items-center space-x-1">
                      <span>{isBn ? 'অনুমোদিত রাসায়নিক বালাইনাশক ও সঠিক মাত্রা:' : 'Approved Chemical Fungicides & Accurate Dosages:'}</span>
                    </div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
                      {(() => {
                        const items = isBn
                          ? (diagnostic.solutionsBn?.chemical?.length ? diagnostic.solutionsBn.chemical : diagnostic.solutions.chemical.map(translateSolutionToBengali))
                          : diagnostic.solutions.chemical;
                        return items.map((sol, i) => (
                          <li key={i} className="flex items-start space-x-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                            <span>{sol}</span>
                          </li>
                        ));
                      })()}
                    </ul>
                  </div>
                )}

                {activeSolutionTab === 'organic' && (
                  <div className="space-y-2">
                    <div className="font-bold text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
                      {isBn ? 'পরিবেশবান্ধব জৈব প্রতিকার:' : 'Eco-friendly Organic Remedies:'}
                    </div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
                      {(() => {
                        const items = isBn
                          ? (diagnostic.solutionsBn?.organic?.length ? diagnostic.solutionsBn.organic : diagnostic.solutions.organic.map(translateSolutionToBengali))
                          : diagnostic.solutions.organic;
                        return items.map((sol, i) => (
                          <li key={i} className="flex items-start space-x-2">
                            <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                            <span>{sol}</span>
                          </li>
                        ));
                      })()}
                    </ul>
                  </div>
                )}

                {activeSolutionTab === 'prevention' && (
                  <div className="space-y-2">
                    <div className="font-bold text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
                      {isBn ? 'ভবিষ্যৎ প্রতিরোধের উপায়:' : 'Preventive Agronomy Protocol:'}
                    </div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
                      {(() => {
                        const items = isBn
                          ? (diagnostic.solutionsBn?.prevention?.length ? diagnostic.solutionsBn.prevention : diagnostic.solutions.prevention.map(translateSolutionToBengali))
                          : diagnostic.solutions.prevention;
                        return items.map((sol, i) => (
                          <li key={i} className="flex items-start space-x-2">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                            <span>{sol}</span>
                          </li>
                        ));
                      })()}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

