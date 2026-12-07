import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const RONGU_AVATAR_SRC =
  '/assets/aistudio/01a15072-09e8-74ce-8d03-d9fe6888d760-traced-01a1da0b-c413-762b-bdef-2d82c7ce66df-0-01a1da0b-c413-762c-b0e6-ae7845124531-transparent_8bf13a4c.png';

interface RiggedParts {
  headUrl: string;
  bodyUrl: string;
  leftArmUrl: string;
  rightArmUrl: string;
}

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
  pause: () => void;
  resume: () => void;
  motion: {
    home: { x: number; z: number; yaw: number };
    autoFidget: boolean;
    stopActions: () => void;
  };
  destroy: () => void;
}

let cachedRig: RiggedParts | null = null;
let rigPromise: Promise<RiggedParts | null> | null = null;

/**
 * Fallback articulated 2D PNG rig for compact buttons and non-WebGL environments.
 */
function buildRonguRig(): Promise<RiggedParts | null> {
  if (cachedRig) return Promise.resolve(cachedRig);
  if (rigPromise) return rigPromise;

  rigPromise = new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 810;
        const h = img.naturalHeight || 1080;

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const srcCtx = srcCanvas.getContext('2d');
        if (!srcCtx) {
          resolve(null);
          return;
        }
        srcCtx.drawImage(img, 0, 0, w, h);
        const srcData = srcCtx.getImageData(0, 0, w, h).data;

        const makeBuffer = () => new Uint8ClampedArray(w * h * 4);
        const headBuf = makeBuffer();
        const bodyBuf = makeBuffer();
        const leftBuf = makeBuffer();
        const rightBuf = makeBuffer();

        const scaleX = w / 810;
        const scaleY = h / 1080;

        const isBlueShirt = (r: number, g: number, b: number, a: number) =>
          a > 50 && b > 75 && b > r + 22 && b > g + 10;

        const copyPx = (dst: Uint8ClampedArray, i: number) => {
          dst[i] = srcData[i];
          dst[i + 1] = srcData[i + 1];
          dst[i + 2] = srcData[i + 2];
          dst[i + 3] = srcData[i + 3];
        };

        const collarMaxY = Math.round(532 * scaleY);
        const tailMinX = Math.round(515 * scaleX);
        const tailMinY = Math.round(460 * scaleY);
        const leftArmMaxX = Math.round(326 * scaleX);
        const rightArmMinX = Math.round(538 * scaleX);
        const armMinY = Math.round(555 * scaleY);
        const leftArmMaxY = Math.round(805 * scaleY);
        const rightArmMaxY = Math.round(820 * scaleY);

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const a = srcData[i + 3];
            if (a === 0) continue;

            const r = srcData[i];
            const g = srcData[i + 1];
            const b = srcData[i + 2];
            const blue = isBlueShirt(r, g, b, a);

            if (x >= tailMinX && y >= tailMinY && y <= collarMaxY + 12) {
              copyPx(bodyBuf, i);
              continue;
            }
            if (y <= collarMaxY && !blue) {
              copyPx(headBuf, i);
              continue;
            }
            if (x <= leftArmMaxX && y >= armMinY && y <= leftArmMaxY && !blue) {
              copyPx(leftBuf, i);
              continue;
            }
            if (x >= rightArmMinX && y >= armMinY && y <= rightArmMaxY && !blue) {
              copyPx(rightBuf, i);
              continue;
            }
            copyPx(bodyBuf, i);
          }
        }

        const extendShoulderCap = (buf: Uint8ClampedArray, xStart: number, xEnd: number) => {
          const capHeight = Math.round(28 * scaleY);
          for (let x = xStart; x <= xEnd; x++) {
            let topY = -1;
            for (let y = armMinY; y < Math.round(670 * scaleY); y++) {
              const i = (y * w + x) * 4;
              if (buf[i + 3] > 180) {
                topY = y;
                break;
              }
            }
            if (topY > capHeight) {
              const srcI = (topY * w + x) * 4;
              for (let dy = 1; dy <= capHeight; dy++) {
                const dstI = ((topY - dy) * w + x) * 4;
                if (buf[dstI + 3] === 0) {
                  buf[dstI] = buf[srcI];
                  buf[dstI + 1] = buf[srcI + 1];
                  buf[dstI + 2] = buf[srcI + 2];
                  buf[dstI + 3] = Math.round(buf[srcI + 3] * (1 - dy / (capHeight + 6)));
                }
              }
            }
          }
        };

        extendShoulderCap(leftBuf, Math.round(240 * scaleX), leftArmMaxX);
        extendShoulderCap(rightBuf, rightArmMinX, Math.round(630 * scaleX));

        const toUrl = (buf: Uint8ClampedArray): string => {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d')!;
          ctx.putImageData(new ImageData(buf, w, h), 0, 0);
          return c.toDataURL('image/png');
        };

        cachedRig = {
          headUrl: toUrl(headBuf),
          bodyUrl: toUrl(bodyBuf),
          leftArmUrl: toUrl(leftBuf),
          rightArmUrl: toUrl(rightBuf),
        };
        resolve(cachedRig);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = RONGU_AVATAR_SRC;
  });

  return rigPromise;
}

interface RonguAvatarProps {
  alt?: string;
  className?: string;
  use3D?: boolean;
  animate?: boolean;
  subtleAnimate?: boolean;
  showShadow?: boolean;
  reactionKey?: number | string;
  interactive?: boolean;
  gesture?: string;
  speechText?: string;
  mood?: 'calm' | 'happy' | 'heat' | 'drought' | 'flood' | 'cold' | 'shy';
  framing?: 'full' | 'portrait' | 'stage' | 'dock';
  tabletMode?: 'home' | 'chart';
  tabletTitle?: string;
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

const Rongu3DCanvas: React.FC<RonguAvatarProps> = ({
  alt = 'Rongu Guide Mascot',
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
  const [webglFailed, setWebglFailed] = useState(false);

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
        if (!disposed) setWebglFailed(true);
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

  // React to tour step / gesture / tablet / mood updates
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

  if (webglFailed) {
    return (
      <Rongu2DFallback
        alt={alt}
        animate
        showShadow
        interactive={interactive}
        reactionKey={reactionKey}
        className="w-28 sm:w-36 md:w-40 h-auto"
      />
    );
  }

  return (
    <div
      className={`relative select-none ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      } ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Keep instant 2D visual while SDF Web Worker finishes sculpting on very first load */}
      {!isReady && (
        <div className="absolute inset-0 flex items-end justify-center pointer-events-none">
          <Rongu2DFallback
            alt={alt}
            animate
            showShadow={false}
            className="w-24 sm:w-32 h-auto opacity-90"
          />
        </div>
      )}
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

const Rongu2DFallback: React.FC<RonguAvatarProps> = ({
  alt = 'Rongu Guide Mascot',
  className = 'w-28 h-auto',
  animate = false,
  subtleAnimate = false,
  showShadow = false,
  reactionKey,
  interactive = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [rig, setRig] = useState<RiggedParts | null>(cachedRig);
  const [tapCount, setTapCount] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || (!animate && !subtleAnimate)) return;
    let active = true;
    buildRonguRig().then((parts) => {
      if (active && parts) setRig(parts);
    });
    return () => {
      active = false;
    };
  }, [animate, subtleAnimate, prefersReducedMotion]);

  if (prefersReducedMotion || (!animate && !subtleAnimate) || !rig) {
    return (
      <img
        src={RONGU_AVATAR_SRC}
        alt={alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`select-none pointer-events-none object-contain ${className}`}
      />
    );
  }

  if (subtleAnimate && !animate) {
    return (
      <div
        className={`relative aspect-[3/4] inline-block select-none pointer-events-none ${className}`}
        aria-label={alt}
      >
        <motion.img
          src={rig.leftArmUrl}
          alt=""
          aria-hidden="true"
          style={{ transformOrigin: '37.2% 54.5%' }}
          animate={{ rotateZ: [2, 24, 4, 24, 2] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 w-full h-full object-contain z-10 pointer-events-none"
        />
        <motion.img
          src={rig.rightArmUrl}
          alt=""
          aria-hidden="true"
          style={{ transformOrigin: '69.2% 54.5%' }}
          animate={{ rotateZ: [-2, -22, -4, -22, -2] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
          className="absolute inset-0 w-full h-full object-contain z-10 pointer-events-none"
        />
        <motion.img
          src={rig.headUrl}
          alt=""
          aria-hidden="true"
          style={{ transformOrigin: '50% 47%' }}
          animate={{ rotateZ: [-4, 4, -4], y: [0, -1, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 w-full h-full object-contain z-[15] pointer-events-none"
        />
        <img
          src={rig.bodyUrl}
          alt={alt}
          className="absolute inset-0 w-full h-full object-contain z-20 pointer-events-none"
        />
      </div>
    );
  }

  const combinedKey = `${reactionKey ?? 'idle'}-${tapCount}`;
  const isReacting = reactionKey !== undefined || tapCount > 0;

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${
        interactive ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{ perspective: 800 }}
      onClick={
        interactive
          ? (e) => {
              e.stopPropagation();
              setTapCount((c) => c + 1);
            }
          : undefined
      }
    >
      <motion.div
        key={combinedKey}
        initial={isReacting ? { y: 0, scale: 0.96, rotateY: 0 } : false}
        animate={
          isReacting
            ? {
                y: [0, -18, 2, -5, 0],
                rotateY: [0, -14, 10, -3, 0],
                scale: [0.96, 1.05, 0.98, 1.01, 1],
              }
            : undefined
        }
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        whileHover={interactive ? { scale: 1.04 } : undefined}
        whileTap={interactive ? { scale: 0.94 } : undefined}
        style={{ transformOrigin: '50% 94%', transformStyle: 'preserve-3d' }}
        className={`relative aspect-[3/4] ${className}`}
      >
        <motion.div
          key={`larm-${combinedKey}`}
          style={{ transformOrigin: '37.2% 54.5%' }}
          animate={{
            rotateZ: isReacting
              ? [4, 42, 12, 36, 8, 28, 4]
              : [3, 28, 8, 22, 3],
          }}
          transition={{
            duration: isReacting ? 2.6 : 2.8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 z-10 pointer-events-none"
        >
          <img
            src={rig.leftArmUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="w-full h-full object-contain"
          />
        </motion.div>

        <motion.div
          key={`rarm-${combinedKey}`}
          style={{ transformOrigin: '69.2% 54.5%' }}
          animate={{
            rotateZ: isReacting
              ? [-4, -36, -10, -30, -6, -24, -4]
              : [-3, -24, -7, -18, -3],
          }}
          transition={{
            duration: isReacting ? 2.6 : 2.8,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 0.3,
          }}
          className="absolute inset-0 z-10 pointer-events-none"
        >
          <img
            src={rig.rightArmUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="w-full h-full object-contain"
          />
        </motion.div>

        <motion.div
          style={{ transformOrigin: '50% 47%' }}
          animate={{
            rotateZ: [-3.8, 3.4, -2.2, 3.8, -3.8],
            y: [0, -3.5, 0.5, -2.5, 0],
          }}
          transition={{
            duration: 3.1,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 z-[15] pointer-events-none"
        >
          <img
            src={rig.headUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="w-full h-full object-contain"
          />
        </motion.div>

        <motion.div
          style={{ transformOrigin: '50% 94%' }}
          animate={{
            scaleY: [1, 1.024, 0.988, 1.016, 1],
            scaleX: [1, 0.986, 1.012, 0.99, 1],
            rotateZ: [-1, 1, -0.6, 1, -1],
          }}
          transition={{
            duration: 3.1,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 z-20 pointer-events-none"
        >
          <img
            src={rig.bodyUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain"
          />
        </motion.div>
      </motion.div>

      {showShadow && (
        <motion.div
          aria-hidden="true"
          animate={{
            scaleX: [1, 0.86, 1.03, 0.9, 1],
            opacity: [0.42, 0.28, 0.46, 0.32, 0.42],
          }}
          transition={{
            duration: 3.1,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="-mt-2.5 w-20 sm:w-28 h-3 rounded-full bg-black/50 blur-[5px] pointer-events-none"
        />
      )}
    </div>
  );
};

export const RonguAvatar: React.FC<RonguAvatarProps> = (props) => {
  if (props.use3D) {
    return <Rongu3DCanvas {...props} />;
  }
  return <Rongu2DFallback {...props} />;
};
