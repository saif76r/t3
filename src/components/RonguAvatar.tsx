import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';

export interface RonguController {
  on: (event: string, fn: (data?: unknown) => void) => () => void;
  gesture: (name: string, opts?: { duration?: number }) => Promise<void>;
  act: (name: string, opts?: Record<string, unknown>) => Promise<void>;
  dive: (opts?: { splash?: string; stay?: boolean }) => Promise<void>;
  say: (text: string, opts?: { seconds?: number }) => Promise<void>;
  mood: (name: string) => void;
  expression: (name: string) => void;
  setTablet: (mode: string, data?: { title?: string; values?: number[] }) => void;
  setFraming: (name: string) => void;
  followPointer: (on: boolean) => void;
  lookAtViewer: (on: boolean) => void;
  portrait: (size?: number) => string;
  setFrameRate: (fps: number) => void;
  pause: () => void;
  resume: () => void;
  motion: {
    home: { x: number; z: number; yaw: number };
    autoFidget: boolean;
    stopActions: () => void;
  };
  destroy: () => void;
}

export type RonguModule = {
  createRongu: (
    el: HTMLCanvasElement,
    opts?: Record<string, unknown>
  ) => Promise<RonguController>;
};

let ronguModulePromise: Promise<RonguModule> | null = null;

export function loadRonguModule(): Promise<RonguModule> {
  if (ronguModulePromise) return ronguModulePromise;

  ronguModulePromise = new Promise<RonguModule>((resolve, reject) => {
    const win = window as unknown as {
      __krishiRonguReady?: (mod: RonguModule) => void;
      __krishiRonguError?: (err: unknown) => void;
    };

    const s = document.createElement('script');
    const cleanup = () => {
      delete win.__krishiRonguReady;
      delete win.__krishiRonguError;
      if (s.parentNode) s.parentNode.removeChild(s);
    };

    win.__krishiRonguReady = (mod) => {
      cleanup();
      resolve(mod);
    };
    win.__krishiRonguError = (err) => {
      cleanup();
      ronguModulePromise = null;
      reject(err);
    };

    s.type = 'module';
    s.textContent =
      "import('/mascot/rongu.js').then((m) => window.__krishiRonguReady?.(m), (e) => window.__krishiRonguError?.(e));";
    s.onerror = (e) => {
      cleanup();
      ronguModulePromise = null;
      reject(e);
    };
    document.head.appendChild(s);
  });

  return ronguModulePromise;
}

const PORTRAIT_CACHE_KEY = 'krishi_jhupu_portrait_v1';

let cachedPortraitUrl: string | null = (() => {
  try {
    const saved = localStorage.getItem(PORTRAIT_CACHE_KEY);
    return saved && saved.startsWith('data:image/') ? saved : null;
  } catch {
    return null;
  }
})();
const portraitListeners = new Set<(url: string) => void>();

export function publishRonguPortrait(url: string | null | undefined) {
  if (!url || !url.startsWith('data:image/')) return;
  cachedPortraitUrl = url;
  try {
    localStorage.setItem(PORTRAIT_CACHE_KEY, url);
  } catch {
    // storage quota optional
  }
  portraitListeners.forEach((fn) => fn(url));
}

interface RonguAvatarProps {
  alt?: string;
  className?: string;
  use3D?: boolean;
  reactionKey?: number | string;
  interactive?: boolean;
  gesture?: string;
  speechText?: string;
  mood?: 'calm' | 'happy' | 'heat' | 'drought' | 'flood' | 'cold' | 'shy';
  framing?: 'full' | 'portrait' | 'stage' | 'dock';
  tabletMode?: 'home' | 'chart';
  tabletTitle?: string;
}

const Rongu3DCanvas: React.FC<RonguAvatarProps> = ({
  alt = 'Jhupu Guide Mascot',
  className = 'w-44 h-56',
  reactionKey,
  interactive = true,
  gesture = 'wave',
  speechText,
  mood = 'calm',
  framing = 'dock',
  tabletMode = 'home',
  tabletTitle = 'Krishi Guide',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<RonguController | null>(null);
  const [isReady, setIsReady] = useState(false);

  const initialPropsRef = useRef({
    gesture,
    speechText,
    mood,
    tabletMode,
    tabletTitle,
  });
  initialPropsRef.current = { gesture, speechText, mood, tabletMode, tabletTitle };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;

    (async () => {
      try {
        const mod = await loadRonguModule();
        if (disposed || !canvasRef.current) return;

        const ctrl = await mod.createRongu(canvasRef.current, {
          framing,
          interactive,
          passThrough: false,
          followPointer: true,
          lookAtViewer: true,
          shadows: true,
          quality: 1,
          reducedMotion: Boolean(prefersReducedMotion),
          restYaw: -0.52,
        });

        if (disposed) {
          ctrl.destroy();
          return;
        }

        controllerRef.current = ctrl;
        const init = initialPropsRef.current;
        ctrl.setTablet(init.tabletMode, { title: init.tabletTitle });
        if (init.mood) ctrl.mood(init.mood);
        if (init.gesture) ctrl.gesture(init.gesture);
        if (init.speechText) ctrl.say(init.speechText);
        setIsReady(true);
      } catch {
        // WebGL unavailable
      }
    })();

    return () => {
      disposed = true;
      setIsReady(false);
      if (controllerRef.current) {
        controllerRef.current.destroy();
        controllerRef.current = null;
      }
    };
  }, [framing, interactive, prefersReducedMotion]);

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl || !isReady) return;

    ctrl.setTablet(tabletMode, { title: tabletTitle });
    if (mood) ctrl.mood(mood);
    if (gesture) {
      if (gesture === 'celebrate' || gesture === 'hop' || gesture === 'spin') {
        ctrl.act(gesture);
      } else {
        ctrl.gesture(gesture);
      }
    }
    if (speechText) {
      ctrl.say(speechText);
    }
  }, [isReady, reactionKey, gesture, speechText, mood, tabletMode, tabletTitle]);

  return (
    <div
      className={`relative select-none ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      } ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <canvas
        ref={canvasRef}
        aria-label={alt}
        className={`w-full h-full block transition-opacity duration-300 ${
          isReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};

/**
 * Compact 3D Rongu face portrait badge (live snapshot from WebGL Rongu).
 */
export const RonguAvatar: React.FC<RonguAvatarProps> = (props) => {
  const [portraitUrl, setPortraitUrl] = useState<string | null>(cachedPortraitUrl);

  useEffect(() => {
    if (props.use3D) return;
    if (cachedPortraitUrl) setPortraitUrl(cachedPortraitUrl);
    const onPortrait = (url: string) => setPortraitUrl(url);
    portraitListeners.add(onPortrait);
    return () => {
      portraitListeners.delete(onPortrait);
    };
  }, [props.use3D]);

  if (props.use3D) {
    return <Rongu3DCanvas {...props} />;
  }

  if (portraitUrl) {
    return (
      <img
        src={portraitUrl}
        alt={props.alt || 'Jhupu'}
        draggable={false}
        className={`rounded-full object-cover select-none pointer-events-none ${props.className || 'w-6 h-6'}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-emerald-500/15 text-[#0B5334] dark:text-[#BFE84C] shrink-0 select-none pointer-events-none ${
        props.className || 'w-6 h-6'
      }`}
      aria-label={props.alt || 'Jhupu'}
    >
      <Sparkles className="w-3.5 h-3.5" />
    </span>
  );
};
