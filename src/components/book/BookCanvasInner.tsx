"use client";

import "@/lib/three-clock-compat";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Canvas } from "@react-three/fiber";
import { Bookmark, ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import BookThreeModel from "@/components/book/BookThreeModel";
import { attachWebGLContextHandlers } from "@/lib/webgl-context";
import StardustParticles from "@/components/StardustParticles";
import type { BookPage } from "@/types/book";
import {
  buildSpreads,
  spreadPrimaryPage,
  spreadPrimaryPageIndex,
} from "@/lib/book-spreads";
import { isMobileDevice } from "@/lib/device";
import {
  enterImmersiveFullscreen,
  exitImmersiveFullscreen,
} from "@/lib/immersive-fullscreen";
import { btnSecondary } from "@/lib/ui";
import KbdHelpPanel from "@/components/KbdHelpPanel";
import { useT } from "@/components/I18nProvider";
import { buildPageSpeech, isReadAloudEnabled, speakPageText } from "@/lib/read-aloud";

const KBD_HELP_KEY = "stellar-kbd-help-dismissed";
const iconSm = "h-4 w-4";
const TILT_MAX_X = 0.05;
const TILT_MAX_Y = 0.052;
const SWIPE_THRESHOLD = 48;
const HORIZONTAL_LOCK_PX = 10;

type PerformanceMode = "full" | "lite";

const PERF_CONFIG = {
  full: {
    canvasClass: "h-[420px] w-full touch-pan-y sm:h-[480px]",
    camera: { position: [0, 0.15, 4.2] as [number, number, number], fov: 42 },
    bookScale: 1,
    shadows: true,
    dprMax: 2,
    frameloop: "always" as const,
  },
  lite: {
    canvasClass: "h-[min(56vh,600px)] min-h-[400px] w-full touch-pan-y sm:min-h-[460px]",
    camera: { position: [0, 0.02, 3.05] as [number, number, number], fov: 38 },
    bookScale: 1.05,
    shadows: false,
    dprMax: 1.5,
    frameloop: "demand" as const,
  },
};

export interface Book3DHandle {
  enterFullscreen: () => Promise<void>;
  exitFullscreen: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
  flipNext: () => void;
  flipPrev: () => void;
  toggleAutoFlip: () => void;
  getCurrentIndex: () => number;
  getCurrentSpreadIndex: () => number;
  getCurrentPage: () => BookPage | undefined;
  goToSpread: (spreadIndex: number) => void;
}

export interface Book3DProps {
  pages: BookPage[];
  autoFlip?: boolean;
  autoFlipInterval?: number;
  autoFlipResumeAfterMs?: number;
  initialSpreadIndex?: number;
  className?: string;
  theme?: string;
  soundEnabled?: boolean;
  enableGestures?: boolean;
  enableFullscreen?: boolean;
  enableDoubleTapFullscreen?: boolean;
  showControls?: boolean;
  stardustEnabled?: boolean;
  pearlescentEnabled?: boolean;
  goldFoilEnabled?: boolean;
  enableGyroscope?: boolean;
  hapticFlipEnabled?: boolean;
  enableKeyboardShortcuts?: boolean;
  enableHoverTilt?: boolean;
  performanceMode?: PerformanceMode;
  spineTitle?: string;
  onSharePage?: (pageIndex: number, page: BookPage) => void;
  onSpreadChange?: (spreadIndex: number, pageIndex: number) => void;
}

const BookCanvasInner = forwardRef<Book3DHandle, Book3DProps>(
  function BookCanvasInner(props, ref) {
    const {
      pages,
      autoFlip = false,
      autoFlipInterval = 4000,
      autoFlipResumeAfterMs = 30_000,
      initialSpreadIndex = 0,
      className = "",
      theme = "default",
      soundEnabled = true,
      enableGestures = false,
      enableFullscreen = false,
      showControls = true,
      stardustEnabled = false,
      goldFoilEnabled = false,
      enableKeyboardShortcuts = false,
      enableHoverTilt = false,
      performanceMode = "full",
      spineTitle,
      onSharePage,
      onSpreadChange,
    } = props;

    const t = useT();
    const resolvedSpineTitle = spineTitle ?? t("bookCanvas.defaultSpine");
    const immersiveRef = useRef<HTMLDivElement>(null);
    const canvasWrapRef = useRef<HTMLDivElement>(null);
    const flipNextRef = useRef<(() => void) | null>(null);
    const flipPrevRef = useRef<(() => void) | null>(null);
    const autoFlipNextRef = useRef<(() => void) | null>(null);
    const rewindToStartRef = useRef<(() => void) | null>(null);
    const goToSpreadRef = useRef<((index: number, animate?: boolean) => void) | null>(
      null,
    );
    const isFlippingRef = useRef(false);
    const bookActiveRef = useRef(false);
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);
    const horizontalSwipeRef = useRef(false);
    const invalidateRef = useRef<(() => void) | null>(null);
    const tiltRafRef = useRef(0);
    const pendingTiltRef = useRef({ x: 0, y: 0 });

    const perf = PERF_CONFIG[performanceMode];
    const isLite = performanceMode === "lite";

    const spreads = buildSpreads(pages);
    const clampedInitial = Math.max(0, Math.min(initialSpreadIndex, spreads.length - 1));
    const [spreadIndex, setSpreadIndex] = useState(clampedInitial);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [autoFlipPaused, setAutoFlipPaused] = useState(false);
    const [showKbdHelp, setShowKbdHelp] = useState(false);
    const [hint, setHint] = useState<"left" | "right" | null>(null);
    const [kbdFlash, setKbdFlash] = useState<"left" | "right" | "bookmark" | null>(null);
    const kbdFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const autoFlipResumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [hoverTilt, setHoverTilt] = useState({ x: 0, y: 0 });
    const [canvasInView, setCanvasInView] = useState(true);
    const spreadIndexRef = useRef(clampedInitial);

    useEffect(() => {
      spreadIndexRef.current = spreadIndex;
      invalidateRef.current?.();
      const pageIndex = spreadPrimaryPageIndex(pages, spreadIndex);
      onSpreadChange?.(spreadIndex, pageIndex);

      if (isReadAloudEnabled()) {
        const page = spreadPrimaryPage(pages, spreadIndex);
        if (page) {
          const text = buildPageSpeech({
            isCover: page.isCover,
            title: page.title,
            caption: page.caption,
            pageIndex,
          });
          speakPageText(text);
        }
      }
    }, [spreadIndex, pages, onSpreadChange]);

    useEffect(() => {
      if (!isLite) return;
      const el = canvasWrapRef.current;
      if (!el) return;
      const observer = new IntersectionObserver(
        ([entry]) => setCanvasInView(entry?.isIntersecting ?? false),
        { threshold: 0.12 },
      );
      observer.observe(el);
      return () => observer.disconnect();
    }, [isLite]);

    useEffect(
      () => () => {
        if (tiltRafRef.current) cancelAnimationFrame(tiltRafRef.current);
      },
      [],
    );

    useEffect(() => {
      if (!isLite || !enableHoverTilt) return;
      invalidateRef.current?.();
    }, [hoverTilt, isLite, enableHoverTilt]);

    useEffect(() => {
      if (!enableKeyboardShortcuts) return;
      try {
        if (!localStorage.getItem(KBD_HELP_KEY)) setShowKbdHelp(true);
      } catch {
        setShowKbdHelp(true);
      }
    }, [enableKeyboardShortcuts]);

    const pauseAutoFlipTemporarily = useCallback(() => {
      setAutoFlipPaused(true);
      if (autoFlipResumeTimer.current) {
        clearTimeout(autoFlipResumeTimer.current);
      }
      if (autoFlip && autoFlipResumeAfterMs > 0) {
        autoFlipResumeTimer.current = setTimeout(() => {
          setAutoFlipPaused(false);
        }, autoFlipResumeAfterMs);
      }
    }, [autoFlip, autoFlipResumeAfterMs]);

    const handleFlipStart = useCallback(
      (manual: boolean) => {
        if (manual) pauseAutoFlipTemporarily();
      },
      [pauseAutoFlipTemporarily],
    );

    const enterFullscreen = useCallback(async () => {
      if (!immersiveRef.current) return;
      try {
        await enterImmersiveFullscreen(immersiveRef.current);
      } catch {
        // unsupported
      }
    }, []);

    const exitFullscreen = useCallback(async () => {
      try {
        await exitImmersiveFullscreen();
      } catch {
        // unsupported
      }
    }, []);

    const toggleFullscreen = useCallback(async () => {
      if (document.fullscreenElement === immersiveRef.current) {
        await exitFullscreen();
      } else {
        await enterFullscreen();
      }
    }, [enterFullscreen, exitFullscreen]);

    const flipNext = useCallback(() => {
      pauseAutoFlipTemporarily();
      flipNextRef.current?.();
    }, [pauseAutoFlipTemporarily]);

    const flipPrev = useCallback(() => {
      pauseAutoFlipTemporarily();
      flipPrevRef.current?.();
    }, [pauseAutoFlipTemporarily]);

    const isDocumentRtl = useCallback(
      () => typeof document !== "undefined" && document.documentElement.dir === "rtl",
      [],
    );

    const goForward = useCallback(() => {
      if (isDocumentRtl()) flipPrev();
      else flipNext();
    }, [flipNext, flipPrev, isDocumentRtl]);

    const goBack = useCallback(() => {
      if (isDocumentRtl()) flipNext();
      else flipPrev();
    }, [flipNext, flipPrev, isDocumentRtl]);

    const toggleAutoFlip = useCallback(() => {
      if (!autoFlip) return;
      setAutoFlipPaused((v) => !v);
    }, [autoFlip]);

    const flashKbd = useCallback((kind: "left" | "right" | "bookmark") => {
      if (kbdFlashTimer.current) clearTimeout(kbdFlashTimer.current);
      setKbdFlash(kind);
      kbdFlashTimer.current = setTimeout(() => setKbdFlash(null), 480);
    }, []);

    useEffect(
      () => () => {
        if (kbdFlashTimer.current) clearTimeout(kbdFlashTimer.current);
        if (autoFlipResumeTimer.current) clearTimeout(autoFlipResumeTimer.current);
      },
      [],
    );

    useImperativeHandle(ref, () => ({
      enterFullscreen,
      exitFullscreen,
      toggleFullscreen,
      flipNext,
      flipPrev,
      toggleAutoFlip,
      getCurrentIndex: () => spreadPrimaryPageIndex(pages, spreadIndexRef.current),
      getCurrentSpreadIndex: () => spreadIndexRef.current,
      getCurrentPage: () => spreadPrimaryPage(pages, spreadIndexRef.current),
      goToSpread: (index: number) => {
        goToSpreadRef.current?.(index, true);
      },
    }));

    useEffect(() => {
      const onFs = () =>
        setIsFullscreen(document.fullscreenElement === immersiveRef.current);
      document.addEventListener("fullscreenchange", onFs);
      return () => document.removeEventListener("fullscreenchange", onFs);
    }, []);

    useEffect(() => {
      if (!autoFlip || spreads.length <= 1 || autoFlipPaused) return;
      const timer = setInterval(() => {
        if (isFlippingRef.current) return;
        if (spreadIndexRef.current >= spreads.length - 1) {
          rewindToStartRef.current?.();
        } else {
          autoFlipNextRef.current?.();
        }
      }, autoFlipInterval);
      return () => clearInterval(timer);
    }, [autoFlip, autoFlipInterval, spreads.length, autoFlipPaused]);

    useEffect(() => {
      if (!enableKeyboardShortcuts) return;
      const onKey = (e: KeyboardEvent) => {
        if (!bookActiveRef.current) return;
        const t = e.target as HTMLElement;
        if (["INPUT", "TEXTAREA", "SELECT"].includes(t?.tagName ?? "")) return;
        switch (e.key) {
          case " ":
            if (autoFlip) {
              e.preventDefault();
              flashKbd("bookmark");
              toggleAutoFlip();
            }
            break;
          case "ArrowLeft":
            e.preventDefault();
            flashKbd("left");
            goBack();
            break;
          case "ArrowRight":
            e.preventDefault();
            flashKbd("right");
            goForward();
            break;
          case "f":
          case "F":
            if (enableFullscreen) {
              e.preventDefault();
              void toggleFullscreen();
            }
            break;
          case "s":
          case "S":
            if (onSharePage) {
              e.preventDefault();
              const idx = spreadPrimaryPageIndex(pages, spreadIndexRef.current);
              const page = spreadPrimaryPage(pages, spreadIndexRef.current);
              if (page) onSharePage(idx, page);
            }
            break;
          default:
            break;
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [
      autoFlip,
      enableFullscreen,
      enableKeyboardShortcuts,
      goForward,
      goBack,
      onSharePage,
      pages,
      toggleAutoFlip,
      toggleFullscreen,
      flashKbd,
    ]);

    const dismissKbdHelp = () => {
      setShowKbdHelp(false);
      try {
        localStorage.setItem(KBD_HELP_KEY, "1");
      } catch {
        // ignore
      }
    };

    const applyHoverTilt = useCallback(
      (nx: number, ny: number) => {
        const next = {
          x: -ny * TILT_MAX_X,
          y: nx * TILT_MAX_Y,
        };
        if (isLite) {
          pendingTiltRef.current = next;
          if (!tiltRafRef.current) {
            tiltRafRef.current = requestAnimationFrame(() => {
              tiltRafRef.current = 0;
              setHoverTilt(pendingTiltRef.current);
            });
          }
          return;
        }
        setHoverTilt(next);
      },
      [isLite],
    );

    const handlePointerMove = useCallback(
      (clientX: number, clientY: number) => {
        const rect = immersiveRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const ratioX = x / rect.width;
        if (ratioX > 0.62) setHint("right");
        else if (ratioX < 0.38) setHint("left");
        else setHint(null);

        if (enableHoverTilt) {
          const nx = (x / rect.width - 0.5) * 2;
          const ny = (y / rect.height - 0.5) * 2;
          applyHoverTilt(nx, ny);
        }
      },
      [enableHoverTilt, applyHoverTilt],
    );

    const handleTouchStart = useCallback(
      (e: React.TouchEvent) => {
        if (!enableGestures) return;
        const t = e.touches[0];
        if (!t) return;
        horizontalSwipeRef.current = false;
        touchStartRef.current = { x: t.clientX, y: t.clientY };
      },
      [enableGestures],
    );

    const handleTouchMove = useCallback(
      (e: React.TouchEvent) => {
        if (!enableGestures) return;
        const start = touchStartRef.current;
        const t = e.touches[0];
        if (!start || !t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > HORIZONTAL_LOCK_PX && Math.abs(dx) > Math.abs(dy) * 0.85) {
          horizontalSwipeRef.current = true;
          e.preventDefault();
        }
      },
      [enableGestures],
    );

    const handleTouchEnd = useCallback(
      (e: React.TouchEvent) => {
        if (!enableGestures) return;
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start) return;
        const t = e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (
          !horizontalSwipeRef.current &&
          (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy))
        ) {
          return;
        }
        if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) goForward();
        else goBack();
        horizontalSwipeRef.current = false;
      },
      [enableGestures, goForward, goBack],
    );

    useEffect(() => {
      const el = canvasWrapRef.current;
      if (!el || !enableGestures) return;

      let wheelAccum = 0;
      let wheelRaf = 0;

      const onWheel = (e: WheelEvent) => {
        if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 0.6) return;
        e.preventDefault();
        wheelAccum += e.deltaX;
        if (wheelRaf) return;
        wheelRaf = requestAnimationFrame(() => {
          wheelRaf = 0;
          if (Math.abs(wheelAccum) < 72) return;
          if (wheelAccum > 0) goForward();
          else goBack();
          wheelAccum = 0;
        });
      };

      el.addEventListener("wheel", onWheel, { passive: false });
      return () => {
        el.removeEventListener("wheel", onWheel);
        if (wheelRaf) cancelAnimationFrame(wheelRaf);
      };
    }, [enableGestures, goForward, goBack]);

    useEffect(() => {
      const el = canvasWrapRef.current;
      if (!el || !enableGestures) return;

      const onTouchMove = (e: TouchEvent) => {
        const start = touchStartRef.current;
        const t = e.touches[0];
        if (!start || !t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > HORIZONTAL_LOCK_PX && Math.abs(dx) > Math.abs(dy) * 0.85) {
          horizontalSwipeRef.current = true;
          e.preventDefault();
        }
      };

      el.addEventListener("touchmove", onTouchMove, { passive: false });
      return () => el.removeEventListener("touchmove", onTouchMove);
    }, [enableGestures]);

    const enableOrbit = !isLite && enableGestures && !isMobileDevice();

    const frameloop = isLite ? (canvasInView ? perf.frameloop : "never") : perf.frameloop;

    const deviceDpr = typeof window !== "undefined" ? window.devicePixelRatio : 1;

    return (
      <div
        ref={immersiveRef}
        tabIndex={enableKeyboardShortcuts ? 0 : undefined}
        className={`book-canvas-inner relative outline-none ${isFullscreen ? "flex h-full w-full flex-col bg-[#030014]" : ""} ${className}`}
        onMouseEnter={() => {
          bookActiveRef.current = true;
        }}
        onMouseLeave={() => {
          bookActiveRef.current = false;
          setHint(null);
          if (enableHoverTilt) setHoverTilt({ x: 0, y: 0 });
          if (tiltRafRef.current) {
            cancelAnimationFrame(tiltRafRef.current);
            tiltRafRef.current = 0;
          }
        }}
        onFocus={() => {
          bookActiveRef.current = true;
        }}
        onBlur={() => {
          bookActiveRef.current = false;
        }}
        onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
      >
        {stardustEnabled && <StardustParticles />}

        {autoFlip && spreads.length > 1 && (
          <button
            type="button"
            onClick={toggleAutoFlip}
            className={`book-auto-bookmark absolute right-2 top-2 z-30 rounded-lg bg-black/30 p-2 backdrop-blur-sm transition-opacity hover:bg-black/45 sm:right-4 sm:top-4 ${
              autoFlipPaused ? "book-auto-bookmark--paused" : ""
            } ${kbdFlash === "bookmark" ? "book-auto-bookmark--kbd-flash" : ""}`}
            aria-label={
              autoFlipPaused
                ? t("bookCanvas.autoFlipResume")
                : t("bookCanvas.autoFlipPause")
            }
          >
            <Bookmark
              className={`h-5 w-5 sm:h-6 sm:w-6 ${
                autoFlipPaused ? "text-accent" : "fill-amber-300/80 text-warm"
              }`}
              strokeWidth={1.5}
            />
          </button>
        )}

        {enableKeyboardShortcuts && showKbdHelp && (
          <KbdHelpPanel
            className="absolute bottom-20 left-4 right-4 z-30 mx-auto max-w-sm sm:bottom-4 sm:left-auto sm:right-4 sm:mx-0"
            items={[
              { keys: ["←", "→"], label: t("bookCanvas.kbdSpread") },
              ...(autoFlip
                ? [{ keys: ["空格"], label: t("bookCanvas.kbdAutoFlip") }]
                : []),
            ]}
            onDismiss={dismissKbdHelp}
          />
        )}

        {hint === "right" && spreadIndex < spreads.length - 1 && (
          <div
            className={`edge-hint pointer-events-none absolute right-[8%] top-1/2 z-20 -translate-y-1/2 rounded-l-lg bg-white/10 px-2 py-4 backdrop-blur-sm ${
              kbdFlash === "right" ? "edge-hint-kbd-flash" : ""
            }`}
          >
            <ChevronRight className="h-6 w-6 text-fg-muted" />
          </div>
        )}
        {hint === "left" && spreadIndex > 0 && (
          <div
            className={`edge-hint pointer-events-none absolute left-[8%] top-1/2 z-20 -translate-y-1/2 rounded-r-lg bg-white/10 px-2 py-4 backdrop-blur-sm ${
              kbdFlash === "left" ? "edge-hint-kbd-flash" : ""
            }`}
          >
            <ChevronLeft className="h-6 w-6 text-fg-muted" />
          </div>
        )}
        {kbdFlash === "right" && spreadIndex < spreads.length - 1 && hint !== "right" && (
          <div className="edge-hint edge-hint-kbd-flash pointer-events-none absolute right-[8%] top-1/2 z-20 -translate-y-1/2 rounded-l-lg bg-amber-400/10 px-2 py-4 backdrop-blur-sm">
            <ChevronRight className="h-6 w-6 text-warm/80" />
          </div>
        )}
        {kbdFlash === "left" && spreadIndex > 0 && hint !== "left" && (
          <div className="edge-hint edge-hint-kbd-flash pointer-events-none absolute left-[8%] top-1/2 z-20 -translate-y-1/2 rounded-r-lg bg-amber-400/10 px-2 py-4 backdrop-blur-sm">
            <ChevronLeft className="h-6 w-6 text-warm/80" />
          </div>
        )}

        <div
          ref={canvasWrapRef}
          className={`${perf.canvasClass} touch-pan-y`}
          style={{ touchAction: "pan-y" }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <Canvas
            frameloop={frameloop}
            shadows={perf.shadows ? "percentage" : false}
            dpr={[1, Math.min(perf.dprMax, deviceDpr)]}
            camera={{
              position: perf.camera.position,
              fov: perf.camera.fov,
              near: 0.1,
              far: 50,
            }}
            gl={{
              antialias: !isLite,
              alpha: true,
              powerPreference: isLite ? "low-power" : "high-performance",
            }}
            onCreated={({ gl, invalidate }) => {
              invalidateRef.current = invalidate;
              attachWebGLContextHandlers(gl.domElement, invalidate);
              invalidate();
            }}
          >
            <BookThreeModel
              pages={pages}
              theme={theme}
              spineTitle={resolvedSpineTitle}
              goldFoilEnabled={goldFoilEnabled}
              soundEnabled={soundEnabled}
              enableOrbit={enableOrbit}
              enableGestures={enableGestures}
              shadowsEnabled={perf.shadows}
              bookScale={perf.bookScale}
              hoverTilt={hoverTilt}
              spreadIndex={spreadIndex}
              onSpreadChange={setSpreadIndex}
              onFlipStart={handleFlipStart}
              flipNextRef={flipNextRef}
              flipPrevRef={flipPrevRef}
              autoFlipNextRef={autoFlipNextRef}
              rewindToStartRef={rewindToStartRef}
              goToSpreadRef={goToSpreadRef}
              isFlippingRef={isFlippingRef}
            />
          </Canvas>
        </div>

        {showControls && (
          <div className="mt-6 flex items-center justify-center gap-3 sm:mt-8 sm:gap-4">
            <button
              type="button"
              onClick={flipPrev}
              disabled={spreadIndex === 0}
              style={{ "--glow-index": 0 } as CSSProperties}
              className={`${btnSecondary} !rounded-full px-4 py-2`}
              aria-label={t("bookCanvas.prevSpread")}
            >
              <ChevronLeft className={iconSm} strokeWidth={2} />
            </button>
            <span className="text-xs text-fg-subtle">
              {spreadIndex + 1} / {spreads.length}
            </span>
            <button
              type="button"
              onClick={flipNext}
              disabled={spreadIndex >= spreads.length - 1}
              style={{ "--glow-index": 1 } as CSSProperties}
              className={`${btnSecondary} !rounded-full px-4 py-2`}
              aria-label={t("bookCanvas.nextSpread")}
            >
              <ChevronRight className={iconSm} strokeWidth={2} />
            </button>
            {enableFullscreen && (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className={`${btnSecondary} !rounded-full px-3 py-2`}
                aria-label={
                  isFullscreen ? t("album.exitFullscreen") : t("album.fullscreen")
                }
              >
                {isFullscreen ? (
                  <Minimize2 className={iconSm} strokeWidth={2} />
                ) : (
                  <Maximize2 className={iconSm} strokeWidth={2} />
                )}
              </button>
            )}
          </div>
        )}
      </div>
    );
  },
);

export default BookCanvasInner;
