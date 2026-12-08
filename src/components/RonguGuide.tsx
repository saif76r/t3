import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  X,
  ArrowRight,
  ArrowLeft,
  ListOrdered,
  Check,
  ExternalLink,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { Language } from '../types';
import {
  RonguAvatar,
  RonguController,
  loadRonguModule,
  publishRonguPortrait,
} from './RonguAvatar';

export interface RonguTourStep {
  id: string;
  targetSelector: string;
  chapterBn: string;
  chapterEn: string;
  messageBn: string;
  messageEn: string;
  gesture: string;
  mood?: 'calm' | 'happy' | 'heat' | 'drought' | 'flood' | 'cold' | 'shy';
  tabletMode?: 'home' | 'chart';
  actionTab?: string;
  actionLabelBn?: string;
  actionLabelEn?: string;
}

export const RONGU_TOUR_STEPS: RonguTourStep[] = [
  {
    id: 'today',
    targetSelector: '#hero-todays-weather-widget',
    chapterBn: 'আজ',
    chapterEn: 'Today',
    messageBn:
      'আসসালামু আলাইকুম! আমি রঙ্গু। চলুন, আপনার স্মার্ট কৃষি পোর্টালটা এক পাক ঘুরে দেখাই।',
    messageEn:
      'Assalamu Alaikum! I am Rongu. Let me take you on a quick tour of your Krishi Guide portal.',
    gesture: 'salam',
    mood: 'happy',
    tabletMode: 'home',
  },
  {
    id: 'advice',
    targetSelector: '#tour-ai-suggestion',
    chapterBn: 'আজকের পরামর্শ',
    chapterEn: 'AI Advice',
    messageBn:
      'এখানে আপনার জেলার লাইভ আবহাওয়া অনুযায়ী আজকের বপন, সার ও রোগ-বালাইয়ের করণীয় দেখতে পাবেন।',
    messageEn:
      'Here you will find daily planting, fertilizer, and pest-check suggestions tuned to your local weather.',
    gesture: 'readTablet',
    mood: 'calm',
    tabletMode: 'home',
  },
  {
    id: 'tools',
    targetSelector: '#tour-quick-services',
    chapterBn: 'রোগ স্ক্যান ও সেবা',
    chapterEn: 'Leaf Scan & Tools',
    messageBn:
      "পাতার ছবি তুলে সাথে সাথে রোগ ধরতে 'রোগ স্ক্যান' এবং মাটি, ফসল ও বাজারদর সেবা এখান থেকেই খুলুন।",
    messageEn:
      'Tap Leaf Scan to diagnose crop diseases from a photo, or jump straight to Soil, Crops, and Market prices.',
    gesture: 'point',
    mood: 'calm',
    tabletMode: 'home',
    actionTab: 'scan',
    actionLabelBn: 'স্ক্যান খুলুন',
    actionLabelEn: 'Open Scan',
  },
  {
    id: 'satellite',
    targetSelector: '#nasa-earth-data-banner',
    chapterBn: 'স্যাটেলাইট',
    chapterEn: 'Satellite',
    messageBn:
      'নাসা স্যাটেলাইট (MODIS ও IMERG) ও ৬৪ জেলার মানচিত্র থেকে বৃষ্টি, খরা ও বপনের সেরা সময় জানুন।',
    messageEn:
      'Explore NASA MODIS & IMERG satellite telemetry and the 64-district map for rainfall and planting windows.',
    gesture: 'skySoil',
    mood: 'calm',
    tabletMode: 'home',
    actionTab: 'nasa',
    actionLabelBn: 'মানচিত্র দেখুন',
    actionLabelEn: 'Open Map',
  },
  {
    id: 'profit',
    targetSelector: '#supplies-profit-calculator-banner',
    chapterBn: 'খরচ ও লাভ',
    chapterEn: 'Profit Tracker',
    messageBn:
      'সার, বীজ ও সেচের খরচ লিখে রাখুন এবং মৌসুম শেষে সম্ভাব্য লাভ-ক্ষতি এখান থেকেই হিসাব করুন।',
    messageEn:
      'Track seed, fertilizer, and irrigation expenses to estimate your net harvest profit.',
    gesture: 'showTablet',
    mood: 'happy',
    tabletMode: 'chart',
    actionTab: 'supplies',
    actionLabelBn: 'হিসাব খুলুন',
    actionLabelEn: 'Open Calculator',
  },
  {
    id: 'assistant',
    targetSelector: '#navbar-ai-assistant-btn',
    chapterBn: 'এআই কৃষিবিদ',
    chapterEn: 'AI Agronomist',
    messageBn:
      'যেকোনো সময় ফসল, সার বা পোকা নিয়ে বাংলায় লিখে বা মুখে বলে প্রশ্ন করতে আমার সাথে বা এআই কৃষিবিদের সাথে কথা বলুন!',
    messageEn:
      'Chat anytime by text or voice with the AI Agronomist or tap me for quick field help!',
    gesture: 'cheer',
    mood: 'happy',
    tabletMode: 'home',
    actionTab: '__open_chat__',
    actionLabelBn: 'এআই চ্যাট খুলুন',
    actionLabelEn: 'Open AI Chat',
  },
];

const toBnDigits = (val: number | string) =>
  String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

interface RonguGuideOverlayProps {
  isOpen: boolean;
  language: Language;
  farmerName?: string;
  districtName?: string;
  tempC?: number;
  showGreetingBubble?: boolean;
  isSuppressed?: boolean;
  onDismissGreetingBubble?: () => void;
  onStartTour?: () => void;
  onOpenChat?: () => void;
  onClose: () => void;
  onComplete?: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const RonguGuideOverlay: React.FC<RonguGuideOverlayProps> = ({
  isOpen,
  language,
  farmerName,
  districtName,
  tempC,
  showGreetingBubble = false,
  isSuppressed = false,
  onDismissGreetingBubble,
  onStartTour,
  onOpenChat,
  onClose,
  onComplete,
  onNavigateTab,
}) => {
  const isBn = language === 'bn';
  const [stepIndex, setStepIndex] = useState(0);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  // Free-roaming Rongu state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<RonguController | null>(null);
  const [isWebGLReady, setIsWebGLReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isHidden, setIsHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('krishi_rongu_hidden') === 'true';
    } catch {
      return false;
    }
  });
  const [pokeBubbleOpen, setPokeBubbleOpen] = useState(false);
  const [draggedDuringTour, setDraggedDuringTour] = useState(false);

  const isMobile = viewport.w < 640;
  const dockW = isMobile ? 116 : 196;
  const dockH = isMobile ? 146 : 244;

  const getDefaultFreePos = useCallback(
    (vw: number, vh: number) => {
      const mobile = vw < 640;
      const w = mobile ? 116 : 196;
      const h = mobile ? 146 : 244;
      return {
        x: mobile ? 4 : 16,
        y: Math.max(64, vh - h - (mobile ? 74 : 16)),
        w,
      };
    },
    []
  );

  const clampFreePos = useCallback(
    (x: number, y: number, vw = viewport.w, vh = viewport.h) => {
      const mobile = vw < 640;
      const w = mobile ? 116 : 196;
      const h = mobile ? 146 : 244;
      return {
        x: clamp(x, -10, Math.max(-10, vw - w + 10)),
        y: clamp(y, 56, Math.max(56, vh - h - (mobile ? 68 : 8))),
      };
    },
    [viewport.h, viewport.w]
  );

  const [freePos, setFreePos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 16, y: 520 };
    const def = getDefaultFreePos(window.innerWidth, window.innerHeight);
    return { x: def.x, y: def.y };
  });
  const [tourManualPos, setTourManualPos] = useState<{ x: number; y: number } | null>(null);

  const freePosRef = useRef(freePos);
  freePosRef.current = freePos;
  const tourManualPosRef = useRef(tourManualPos);
  tourManualPosRef.current = tourManualPos;
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const isHiddenRef = useRef(isHidden);
  isHiddenRef.current = isHidden;
  const dragOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const chaptersRef = useRef<HTMLDivElement>(null);

  const currentStep = RONGU_TOUR_STEPS[stepIndex] || RONGU_TOUR_STEPS[0];
  const totalSteps = RONGU_TOUR_STEPS.length;
  const isLastStep = stepIndex === totalSteps - 1;

  // Keep viewport tracked & freePos clamped on resize
  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport({ w: vw, h: vh });
      setFreePos((prev) => clampFreePos(prev.x, prev.y, vw, vh));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampFreePos]);

  // If tour starts while Rongu was tucked away, wake him up automatically
  useEffect(() => {
    if (isOpen && isHidden) {
      setIsHidden(false);
      try {
        localStorage.removeItem('krishi_rongu_hidden');
      } catch {}
    }
  }, [isOpen, isHidden]);

  const measureTarget = useCallback(() => {
    if (!isOpen) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });

    const el = document.querySelector(currentStep.targetSelector) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setTargetRect(null);
      return;
    }
    const pad = 6;
    setTargetRect({
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: Math.min(window.innerWidth - 8, r.width + pad * 2),
      height: r.height + pad * 2,
      bottom: Math.min(window.innerHeight - 4, r.bottom + pad),
      right: Math.min(window.innerWidth - 4, r.right + pad),
    });
  }, [isOpen, currentStep.targetSelector]);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
      setChaptersOpen(false);
      setPokeBubbleOpen(false);
      setDraggedDuringTour(false);
      setTourManualPos(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setDraggedDuringTour(false);
    setTourManualPos(null);

    const el = document.querySelector(currentStep.targetSelector) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }

    const t1 = window.setTimeout(measureTarget, 80);
    const t2 = window.setTimeout(measureTarget, 360);
    const t3 = window.setTimeout(measureTarget, 650);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, stepIndex, currentStep.targetSelector, measureTarget]);

  const handleNext = useCallback(() => {
    setChaptersOpen(false);
    if (isLastStep) {
      onComplete?.();
      onClose();
    } else {
      setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1));
    }
  }, [isLastStep, onComplete, onClose, totalSteps]);

  const handlePrev = useCallback(() => {
    setChaptersOpen(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (chaptersOpen) setChaptersOpen(false);
        else onClose();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, chaptersOpen, onClose, handleNext, handlePrev]);

  // Compute Tour bubble + Rongu coordinates when tour is open
  const tourLayout = (() => {
    if (!isOpen) return null;
    const cardEstH = 265;
    const bubbleW = Math.min(430, Math.max(220, viewport.w - dockW - (isMobile ? 20 : 40)));
    const groupW = bubbleW + dockW - 22;
    const groupLeft = clamp((viewport.w - groupW) / 2, 10, Math.max(10, viewport.w - groupW - 10));

    const placeBelow = targetRect && viewport.h - targetRect.bottom >= cardEstH + 22;
    const placeAbove = targetRect && !placeBelow && targetRect.top >= cardEstH + 22;

    let bubbleTop = Math.max(66, viewport.h - cardEstH - (isMobile ? 20 : 34));
    if (placeBelow && targetRect) {
      bubbleTop = Math.min(viewport.h - cardEstH - 16, targetRect.bottom + 14);
    } else if (placeAbove && targetRect) {
      bubbleTop = Math.max(64, targetRect.top - cardEstH - 14);
    }

    const ronguX = clamp(groupLeft + bubbleW - 18, -10, viewport.w - dockW + 10);
    const ronguY = clamp(bubbleTop + cardEstH - dockH + 14, 56, viewport.h - dockH - 8);

    return { bubbleW, bubbleLeft: groupLeft, bubbleTop, ronguX, ronguY };
  })();

  const activeDockPos = (() => {
    if (isOpen && tourLayout) {
      if (draggedDuringTour && tourManualPos) return tourManualPos;
      return { x: tourLayout.ronguX, y: tourLayout.ronguY };
    }
    return freePos;
  })();

  const activeDockPosRef = useRef(activeDockPos);
  activeDockPosRef.current = activeDockPos;

  // Mount ONE persistent free-roaming 3D WebGL Rongu canvas with passThrough + carry
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    const unsubs: Array<() => void> = [];

    (async () => {
      try {
        const mod = await loadRonguModule();
        if (disposed || !canvasRef.current) return;

        const coarse =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(pointer: coarse)').matches;
        const smallViewport =
          typeof window !== 'undefined' && window.innerWidth < 640;
        const mobilePerf = Boolean(coarse || smallViewport);

        const ctrl = await mod.createRongu(canvasRef.current, {
          framing: 'dock',
          interactive: true,
          passThrough: true,
          carry: true,
          followPointer: !coarse,
          lookAtViewer: true,
          shadows: !mobilePerf,
          maxPixelRatio: mobilePerf ? 1.25 : 2,
          quality: mobilePerf ? 0.62 : 0.9,
          restYaw: -0.52,
        });

        if (disposed) {
          ctrl.destroy();
          return;
        }

        controllerRef.current = ctrl;
        ctrl.setFrameRate(mobilePerf ? 24 : 45);
        ctrl.setTablet('home', { title: 'Krishi Guide' });
        ctrl.gesture('wave');
        setIsWebGLReady(true);
        window.requestAnimationFrame(() => {
          if (disposed || !canvasRef.current) return;
          const rect = canvasRef.current.getBoundingClientRect();
          if (rect.width > 10 && rect.height > 10) {
            try {
              publishRonguPortrait(ctrl.portrait(96));
            } catch {}
          }
        });

        unsubs.push(
          ctrl.on('carry-start', () => {
            setIsDragging(true);
            dragOriginRef.current = { ...activeDockPosRef.current };
          }),
          ctrl.on('carry', (payload) => {
            const p = payload as { dx?: number; dy?: number } | undefined;
            if (!p) return;
            const next = clampFreePos(
              dragOriginRef.current.x + (p.dx || 0),
              dragOriginRef.current.y + (p.dy || 0)
            );
            if (isOpenRef.current) {
              setDraggedDuringTour(true);
              setTourManualPos(next);
            } else {
              setFreePos(next);
            }
          }),
          ctrl.on('carry-end', () => {
            setIsDragging(false);
          }),
          ctrl.on('poke', (kind) => {
            if (isOpenRef.current || isHiddenRef.current) return;
            if (kind === 'pet' || kind === 'backflip') return;
            setPokeBubbleOpen((v) => !v);
          })
        );
      } catch {
        if (!disposed) setWebglFailed(true);
      }
    })();

    return () => {
      disposed = true;
      setIsWebGLReady(false);
      for (const off of unsubs) off();
      if (controllerRef.current) {
        controllerRef.current.destroy();
        controllerRef.current = null;
      }
    };
  }, [clampFreePos]);

  // Pause WebGL + hide canvas when suppressed by full-screen modal or user-hidden
  const shouldHideCanvas = isSuppressed || (isHidden && !isOpen);
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (shouldHideCanvas) {
      ctrl.pause();
    } else {
      ctrl.resume();
    }
  }, [shouldHideCanvas]);

  // Dynamically boost FPS during active tour/drag, and keep idle light on mobile
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    const coarse =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;
    const mobilePerf = Boolean(coarse || isMobile);
    if (isOpen || isDragging || pokeBubbleOpen) {
      ctrl.setFrameRate(mobilePerf ? 36 : 60);
    } else {
      ctrl.setFrameRate(mobilePerf ? 24 : 45);
    }
  }, [isMobile, isOpen, isDragging, pokeBubbleOpen]);

  // Personalized Step 1 greeting if farmer name is known
  const messageText = (() => {
    if (stepIndex === 0 && farmerName) {
      return isBn
        ? `আসসালামু আলাইকুম, ${farmerName}! আমি রঙ্গু। চলুন, আপনার কৃষি পোর্টালটা এক পাক ঘুরে দেখাই।`
        : `Assalamu Alaikum, ${farmerName}! I am Rongu. Let me show you around your Krishi Guide portal.`;
    }
    return isBn ? currentStep.messageBn : currentStep.messageEn;
  })();

  // Trigger expressive gesture + speech + tablet screen on tour step changes
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl || !isWebGLReady || !isOpen) return;

    ctrl.setTablet(currentStep.tabletMode || 'home', {
      title: isBn ? 'কৃষি গাইড' : 'Krishi Guide',
    });
    if (currentStep.mood) ctrl.mood(currentStep.mood);
    if (currentStep.gesture) ctrl.gesture(currentStep.gesture);
    ctrl.say(messageText);
  }, [isOpen, stepIndex, isWebGLReady, currentStep, messageText, isBn]);

  // Auto-hide free bubble after 10s unless hovered
  const freeBubbleVisible =
    !isOpen && !isHidden && !isSuppressed && (pokeBubbleOpen || showGreetingBubble);
  const bubbleHoveredRef = useRef(false);

  useEffect(() => {
    if (!freeBubbleVisible) return;
    const t = window.setInterval(() => {
      if (!bubbleHoveredRef.current) {
        setPokeBubbleOpen(false);
        onDismissGreetingBubble?.();
      }
    }, 11000);
    return () => window.clearInterval(t);
  }, [freeBubbleVisible, onDismissGreetingBubble]);

  const handleHideRongu = useCallback(() => {
    setPokeBubbleOpen(false);
    onDismissGreetingBubble?.();
    const ctrl = controllerRef.current;
    if (ctrl) {
      ctrl.say(isBn ? 'মাটির নিচে যাচ্ছি, দরকার হলে ডাকবেন!' : 'Going underground—call me anytime!', {
        seconds: 1.6,
      });
      ctrl.dive({ splash: 'soil', stay: true }).then(() => {
        setIsHidden(true);
        try {
          localStorage.setItem('krishi_rongu_hidden', 'true');
        } catch {}
      });
    } else {
      setIsHidden(true);
    }
  }, [isBn, onDismissGreetingBubble]);

  const handleSummonRongu = useCallback(() => {
    setIsHidden(false);
    try {
      localStorage.removeItem('krishi_rongu_hidden');
    } catch {}
    const ctrl = controllerRef.current;
    if (ctrl) {
      ctrl.resume();
      ctrl.act('emerge', { splash: 'soil' }).then(() => {
        ctrl.gesture('wave');
        ctrl.say(isBn ? 'এই যে, ফিরে এসেছি!' : 'Here I am again!', { seconds: 2.2 });
      });
    }
  }, [isBn]);

  const stepCounterText = isBn
    ? `${toBnDigits(stepIndex + 1)}/${toBnDigits(totalSteps)} · ${currentStep.chapterBn}`
    : `${stepIndex + 1}/${totalSteps} · ${currentStep.chapterEn}`;

  // Free bubble anchor computed relative to Rongu's current free position
  const freeBubbleStyle = (() => {
    if (!freeBubbleVisible) return undefined;
    const bw = Math.min(286, viewport.w - 24);
    const bh = 165;
    const centerX = activeDockPos.x + dockW / 2;
    const left = clamp(centerX - bw / 2, 12, viewport.w - bw - 12);
    const placeAbove = activeDockPos.y >= bh + 66;
    const top = placeAbove
      ? Math.max(64, activeDockPos.y - bh + 18)
      : Math.min(viewport.h - bh - 16, activeDockPos.y + dockH - 12);
    return { left, top, width: bw };
  })();

  return (
    <>
      {/* 1. TOUR SPOTLIGHT + SPEECH BUBBLE OVERLAY (ONLY WHEN TOUR IS ACTIVE) */}
      {isOpen && tourLayout && (
        <div
          className="fixed inset-0 z-[70] pointer-events-none"
          role="dialog"
          aria-modal="true"
          data-rongu-dialog="true"
          aria-label={isBn ? 'রঙ্গু পোর্টাল গাইড' : 'Rongu Portal Guide'}
        >
          {targetRect ? (
            <div
              className="fixed rounded-[24px] ring-2 ring-[#BFE84C] transition-all duration-300 ease-out pointer-events-none"
              style={{
                top: targetRect.top,
                left: targetRect.left,
                width: targetRect.width,
                height: targetRect.height,
                boxShadow: '0 0 0 9999px rgba(4, 18, 13, 0.62)',
              }}
              aria-hidden="true"
            />
          ) : (
            <div
              className="fixed inset-0 bg-[#04120D]/62 backdrop-blur-[2px] pointer-events-none transition-opacity"
              aria-hidden="true"
            />
          )}

          {/* Click blocker behind bubble during tour */}
          <div
            className="fixed inset-0 pointer-events-auto"
            onClick={() => {
              if (chaptersOpen) setChaptersOpen(false);
            }}
            aria-hidden="true"
          />

          {/* Tour Speech Bubble Card */}
          <div
            style={{
              top: tourLayout.bubbleTop,
              left: tourLayout.bubbleLeft,
              width: tourLayout.bubbleW,
            }}
            className="fixed z-[72] pointer-events-auto transition-all duration-300 ease-out"
          >
            <div className="relative rounded-[24px] bg-[#F7F2E8] dark:bg-[#0D281D] text-slate-900 dark:text-slate-100 border border-[#E6DEC8] dark:border-emerald-400/25 shadow-[0_24px_56px_-12px_rgba(3,16,11,0.55)] p-4 sm:p-6">
              <div
                className="hidden sm:block absolute -right-2 top-10 w-4 h-4 rotate-45 bg-[#F7F2E8] dark:bg-[#0D281D] border-t border-r border-[#E6DEC8] dark:border-emerald-400/25 pointer-events-none"
                aria-hidden="true"
              />

              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs sm:text-[13px] font-extrabold tracking-tight text-[#0E4A45] dark:text-[#BFE84C]">
                  {stepCounterText}
                </span>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isBn ? 'গাইড বন্ধ করুন' : 'Close guide'}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[14px] sm:text-[16px] leading-[1.6] font-medium text-slate-800 dark:text-slate-100 min-h-[54px]">
                {messageText}
              </p>

              {currentStep.actionTab && (onNavigateTab || currentStep.actionTab === '__open_chat__') && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const tab = currentStep.actionTab!;
                      onClose();
                      if (tab === '__open_chat__') {
                        onOpenChat?.();
                      } else {
                        onNavigateTab?.(tab);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0E4A45] dark:text-[#BFE84C] hover:underline cursor-pointer"
                  >
                    <span>{isBn ? currentStep.actionLabelBn : currentStep.actionLabelEn}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              )}

              {chaptersOpen && (
                <div
                  ref={chaptersRef}
                  className="mt-3 p-2 rounded-2xl bg-white/85 dark:bg-black/35 border border-[#DFD5BE] dark:border-white/12 grid grid-cols-2 gap-1.5 shadow-sm"
                >
                  {RONGU_TOUR_STEPS.map((st, idx) => {
                    const active = idx === stepIndex;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setStepIndex(idx);
                          setChaptersOpen(false);
                        }}
                        className={`text-left px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-[#0B4643] text-white dark:bg-[#BFE84C] dark:text-slate-950'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-[#EDE5D3] dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="font-mono-tabular opacity-75">
                          {isBn ? toBnDigits(idx + 1) : idx + 1}.
                        </span>
                        <span className="truncate">{isBn ? st.chapterBn : st.chapterEn}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setChaptersOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                      chaptersOpen
                        ? 'bg-[#E5DEC9] dark:bg-white/15 text-[#0B4643] dark:text-[#BFE84C]'
                        : 'text-[#0E4A45] dark:text-[#BFE84C] hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <ListOrdered className="w-4 h-4 shrink-0" />
                    <span>{isBn ? 'অধ্যায়' : 'Chapters'}</span>
                  </button>

                  {stepIndex > 0 && (
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label={isBn ? 'আগের ধাপ' : 'Previous step'}
                      title={isBn ? 'আগের ধাপ' : 'Previous'}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#0B4643] hover:bg-[#083835] dark:bg-[#BFE84C] dark:hover:bg-[#d1f36b] text-white dark:text-slate-950 text-xs sm:text-sm font-extrabold shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {isLastStep
                      ? isBn
                        ? 'শুরু করুন'
                        : 'Finish'
                      : isBn
                      ? 'পরের ধাপ'
                      : 'Next'}
                  </span>
                  {isLastStep ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-6 gap-1.5" aria-hidden="true">
                {RONGU_TOUR_STEPS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx <= stepIndex
                        ? 'bg-[#0B4643] dark:bg-[#BFE84C]'
                        : 'bg-[#E2DAC6] dark:bg-white/15 hover:bg-[#CFC4AB]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. FREE-MODE QUICK SPEECH BUBBLE (WHEN RONGU IS CLICKED OR GREETING) */}
      {freeBubbleVisible && freeBubbleStyle && (
        <div
          style={freeBubbleStyle}
          onMouseEnter={() => {
            bubbleHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            bubbleHoveredRef.current = false;
          }}
          className="fixed z-[39] pointer-events-auto rounded-2xl bg-[#F7F2E8]/98 dark:bg-[#0D281D]/98 text-slate-900 dark:text-slate-100 border border-[#DFD5BE] dark:border-emerald-400/30 shadow-[0_18px_40px_-10px_rgba(3,16,11,0.42)] p-3.5 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <button
            type="button"
            onClick={() => {
              setPokeBubbleOpen(false);
              onDismissGreetingBubble?.();
            }}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <p className="text-[11px] font-black text-[#0B4643] dark:text-[#BFE84C] mb-1">
            {isBn ? 'রঙ্গু · কৃষি সহচর' : 'Rongu · Field Companion'}
          </p>
          <p className="text-xs leading-relaxed font-medium text-slate-800 dark:text-slate-200 pr-4">
            {isBn
              ? `আসসালামু আলাইকুম${farmerName ? ` ${farmerName}` : ''}! আমাকে টেনে যেকোনো জায়গায় নিতে পারেন${
                  districtName && tempC !== undefined
                    ? ` — ${districtName} (${toBnDigits(tempC)}°C)।`
                    : '।'
                }`
              : `Hello${farmerName ? ` ${farmerName}` : ''}! Drag me anywhere on screen or start the portal tour${
                  districtName && tempC !== undefined ? ` (${districtName}, ${tempC}°C)` : ''
                }.`}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {onStartTour && (
              <button
                type="button"
                onClick={() => {
                  setPokeBubbleOpen(false);
                  onStartTour();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B4643] dark:bg-[#BFE84C] text-white dark:text-slate-950 text-[11px] font-extrabold shadow-sm hover:brightness-110 transition-all cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isBn ? 'পোর্টাল গাইড' : 'Portal Tour'}</span>
              </button>
            )}
            {onOpenChat && (
              <button
                type="button"
                onClick={() => {
                  setPokeBubbleOpen(false);
                  onOpenChat();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 dark:bg-white/10 text-[#0B5334] dark:text-emerald-300 border border-[#DFD5BE] dark:border-white/15 text-[11px] font-extrabold hover:brightness-105 transition-all cursor-pointer"
              >
                <span>{isBn ? 'এআই চ্যাট' : 'Ask AI'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={handleHideRongu}
              title={isBn ? 'রঙ্গুকে লুকান' : 'Hide Rongu'}
              className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <EyeOff className="w-3 h-3" />
              <span>{isBn ? 'লুকান' : 'Hide'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. PERSISTENT FREE-ROAMING 3D RONGU DOCK (PASS-THROUGH CANVAS + DRAG-CARRY ANYWHERE) */}
      {!webglFailed && (
        <div
          style={{
            display: shouldHideCanvas ? 'none' : 'block',
            width: dockW,
            height: dockH,
            transform: `translate3d(${activeDockPos.x.toFixed(1)}px, ${activeDockPos.y.toFixed(1)}px, 0)`,
            transition: isDragging
              ? 'none'
              : 'transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`fixed top-0 left-0 pointer-events-none select-none ${
            isOpen ? 'z-[74]' : 'z-[38]'
          }`}
        >
          <canvas
            ref={canvasRef}
            aria-label={isBn ? 'রঙ্গু - মুক্ত কৃষি সহচর' : 'Rongu - Free Companion'}
            className={`w-full h-full block transition-opacity duration-300 ${
              isWebGLReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      )}

      {/* 4. SUMMON PILL WHEN USER HIDES RONGU */}
      {isHidden && !isOpen && !isSuppressed && (
        <button
          type="button"
          onClick={handleSummonRongu}
          className="fixed left-3 sm:left-5 bottom-[78px] sm:bottom-6 z-[38] inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F7F2E8] dark:bg-[#0D281D] text-[#0B4643] dark:text-[#BFE84C] border border-[#DFD5BE] dark:border-[#BFE84C]/35 shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer"
          aria-label={isBn ? 'রঙ্গুকে ডাকুন' : 'Call Rongu'}
        >
          <RonguAvatar alt="Rongu" className="w-6 h-6 object-contain shrink-0" />
          <span className="text-xs font-extrabold whitespace-nowrap">
            {isBn ? 'রঙ্গুকে ডাকুন' : 'Call Rongu'}
          </span>
        </button>
      )}
    </>
  );
};
