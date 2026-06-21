"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import StarWarpBackground from "@/components/visual/StarWarpBackground";
import { useThemeMode } from "@/components/ThemeModeProvider";
import { getGraphicsSettings, type GraphicsTier } from "@/lib/device";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const HOME_STAR_TIERS: Record<
  GraphicsTier,
  { warpCount: number; twinkleCount: number; speed: number }
> = {
  high: { warpCount: 820, twinkleCount: 460, speed: 0.22 },
  medium: { warpCount: 560, twinkleCount: 320, speed: 0.14 },
  low: { warpCount: 320, twinkleCount: 200, speed: 0.08 },
};

function seededRandom(seed: number): () => number {
  let s = seed % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function TwinkleStarField({ count, paused }: { count: number; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<
    { x: number; y: number; r: number; phase: number; speed: number; warm: boolean }[]
  >([]);

  useEffect(() => {
    const rng = seededRandom(90210);
    starsRef.current = Array.from({ length: count }, () => ({
      x: rng(),
      y: rng(),
      r: 0.35 + rng() * 0.95,
      phase: rng() * Math.PI * 2,
      speed: 0.25 + rng() * 0.9,
      warm: rng() < 0.14,
    }));
  }, [count]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (paused) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const t = now / 1000;
      for (const star of starsRef.current) {
        const flicker = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * star.speed + star.phase));
        const alpha = flicker * (0.12 + star.r * 0.18);
        const px = star.x * w;
        const py = star.y * h;
        const glow = star.r * 3.2;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, glow);
        if (star.warm) {
          grad.addColorStop(0, `rgba(251, 191, 36, ${alpha * 0.85})`);
          grad.addColorStop(0.45, `rgba(251, 191, 36, ${alpha * 0.25})`);
          grad.addColorStop(1, "rgba(251, 191, 36, 0)");
        } else {
          grad.addColorStop(0, `rgba(196, 181, 253, ${alpha * 0.75})`);
          grad.addColorStop(0.45, `rgba(196, 181, 253, ${alpha * 0.2})`);
          grad.addColorStop(1, "rgba(196, 181, 253, 0)");
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, glow, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    resize();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 -z-[8]"
      aria-hidden
    />
  );
}

function GalaxyHaze({ className, style }: { className: string; style?: CSSProperties }) {
  return (
    <div
      className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[100%] ${className}`}
      style={style}
      aria-hidden
    />
  );
}

/**
 * Fixed viewport galaxy — layers stacked at top / middle / bottom of the screen
 * so galaxy remains visible no matter how far the user scrolls.
 */
export default function HomeGalaxyBackground() {
  const [mounted, setMounted] = useState(false);
  const reducedMotion = useReducedMotion();
  const { mode } = useThemeMode();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className="pointer-events-none fixed inset-0 -z-10 bg-[var(--color-bg)]"
        aria-hidden
      />
    );
  }

  const gfx = getGraphicsSettings();
  const tier = HOME_STAR_TIERS[gfx.tier];
  const isLight = mode === "light";

  const warpCount = isLight ? Math.floor(tier.warpCount * 0.45) : tier.warpCount;
  const twinkleCount = isLight ? Math.floor(tier.twinkleCount * 0.4) : tier.twinkleCount;
  const speed = reducedMotion || isLight ? 0 : tier.speed;

  return (
    <>
      <div
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--color-bg)]"
        aria-hidden
      >
        {/* Even deep-space wash across the whole viewport */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_150%_110%_at_50%_50%,color-mix(in_srgb,var(--color-primary)_6%,transparent),var(--color-bg)_82%)]" />

        {!isLight ? (
          <>
            {/* Upper band — hero area */}
            <GalaxyHaze
              className="top-[24%] h-[95vh] w-[135vw] rotate-[14deg] opacity-50"
              style={{
                background:
                  "radial-gradient(ellipse 52% 46% at 50% 50%, color-mix(in srgb, var(--color-accent) 10%, transparent) 0%, color-mix(in srgb, var(--color-primary) 5%, transparent) 40%, transparent 74%)",
                filter: "blur(76px)",
              }}
            />

            {/* Middle band — always in view when scrolled halfway */}
            <GalaxyHaze
              className="top-[52%] h-[88vh] w-[128vw] rotate-[10deg] opacity-48"
              style={{
                background:
                  "radial-gradient(ellipse 50% 44% at 50% 50%, color-mix(in srgb, var(--color-accent) 9%, transparent) 0%, color-mix(in srgb, var(--color-primary) 5%, transparent) 42%, transparent 76%)",
                filter: "blur(82px)",
              }}
            />

            {/* Lower band — pricing / footer scroll zone */}
            <GalaxyHaze
              className="top-[78%] h-[82vh] w-[122vw] rotate-[8deg] opacity-52"
              style={{
                background:
                  "radial-gradient(ellipse 48% 42% at 50% 50%, color-mix(in srgb, var(--color-accent) 10%, transparent) 0%, color-mix(in srgb, var(--color-primary) 6%, transparent) 44%, transparent 78%)",
                filter: "blur(84px)",
              }}
            />

            {/* Bottom cushion — fills lower screen edge */}
            <GalaxyHaze
              className="top-[94%] h-[55vh] w-[115vw] opacity-46"
              style={{
                background:
                  "radial-gradient(ellipse 45% 38% at 50% 50%, color-mix(in srgb, var(--color-primary) 9%, transparent) 0%, transparent 72%)",
                filter: "blur(72px)",
              }}
            />

            {/* Soft galactic cores */}
            <GalaxyHaze
              className="top-[28%] h-[min(38vw,300px)] w-[min(38vw,300px)] opacity-38"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 11%, transparent) 0%, transparent 74%)",
                filter: "blur(52px)",
              }}
            />
            <GalaxyHaze
              className="top-[58%] h-[min(28vw,220px)] w-[min(28vw,220px)] opacity-32"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 8%, transparent) 0%, transparent 76%)",
                filter: "blur(48px)",
              }}
            />
            <GalaxyHaze
              className="top-[82%] h-[min(32vw,260px)] w-[min(32vw,260px)] opacity-34"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 10%, transparent) 0%, transparent 74%)",
                filter: "blur(56px)",
              }}
            />
            <GalaxyHaze
              className="top-[28%] h-[min(14vw,100px)] w-[min(14vw,100px)] opacity-28"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--color-warning) 7%, transparent) 0%, transparent 78%)",
                filter: "blur(36px)",
              }}
            />
          </>
        ) : null}

        {/* Lateral vignette — fade side edges only; bottom galaxy bands stay visible */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 72% 140% at 50% 44%, transparent 58%, color-mix(in srgb, var(--color-bg) 88%, transparent) 100%)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--color-bg)]/8 via-transparent to-transparent" />
      </div>

      <StarWarpBackground
        speed={speed}
        starCount={warpCount}
        trailOpacity={reducedMotion || isLight ? 0 : 0.04}
        pixelRatioCap={gfx.pixelRatioCap}
        colorMode={mode}
      />
      {!reducedMotion ? <TwinkleStarField count={twinkleCount} paused={false} /> : null}
    </>
  );
}
