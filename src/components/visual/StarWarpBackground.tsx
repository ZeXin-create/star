"use client";

import { useEffect, useRef } from "react";
import type { ColorMode } from "@/components/ThemeModeProvider";
import { getReducedMotionPreference } from "@/hooks/useReducedMotion";

export interface StarWarpBackgroundProps {
  /** Forward Z travel speed per frame. */
  speed?: number;
  starCount?: number;
  /** Alpha of the motion-trail overlay each frame (0–1). */
  trailOpacity?: number;
  /** Cap canvas device pixel ratio for performance (default 2). */
  pixelRatioCap?: number;
  /** Match app color mode so canvas bg follows --color-bg. */
  colorMode?: ColorMode;
  /** Pause animation loop (e.g. when hero scrolls off-screen). */
  paused?: boolean;
  className?: string;
}

interface Star {
  x: number;
  y: number;
  z: number;
  /** Core color [r,g,b] 0–255 */
  color: [number, number, number];
  radius: number;
}

const MAX_DEPTH = 2000;
const FOCAL = 256;

function prefersReducedMotion(): boolean {
  return getReducedMotionPreference();
}

function readThemeBgRgb(): [number, number, number] {
  if (typeof document === "undefined") return [3, 0, 20];
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--color-bg")
    .trim();
  if (!raw.startsWith("#")) return [3, 0, 20];
  const hex = raw.slice(1);
  const normalized =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  const value = Number.parseInt(normalized, 16);
  if (Number.isNaN(value)) return [3, 0, 20];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Stellar color temperature — warm / neutral / cool. */
function randomStarColor(light = false): [number, number, number] {
  if (light) {
    const t = Math.random();
    // Brighter, more saturated specks for light mode
    if (t < 0.3) return [139, 92, 246]; // vivid violet
    if (t < 0.55) return [124, 58, 237]; // primary purple
    if (t < 0.75) return [245, 158, 11]; // warm amber
    return [59, 130, 246]; // cool blue
  }
  const t = Math.random();
  // More warm gold stars (35% → 40%)
  if (t < 0.4) {
    return [
      255,
      Math.floor(225 + Math.random() * 30),
      Math.floor(170 + Math.random() * 55),
    ];
  }
  // Brighter white-blue range
  if (t < 0.7) {
    const c = Math.floor(245 + Math.random() * 10);
    return [c, c, Math.floor(c + Math.random() * 10)];
  }
  // Brighter cool blue
  return [
    Math.floor(170 + Math.random() * 70),
    Math.floor(200 + Math.random() * 50),
    255,
  ];
}

function spawnStar(light = false): Star {
  return {
    x: (Math.random() - 0.5) * MAX_DEPTH * 2,
    y: (Math.random() - 0.5) * MAX_DEPTH * 2,
    z: Math.random() * MAX_DEPTH + 1,
    color: randomStarColor(light),
    radius: 0.6 + Math.random() * 1.4,
  };
}

function project(
  star: Star,
  cx: number,
  cy: number,
): { px: number; py: number; scale: number } | null {
  if (star.z <= 0.5) return null;
  const scale = FOCAL / star.z;
  return {
    px: star.x * scale + cx,
    py: star.y * scale + cy,
    scale,
  };
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  scale: number,
  color: [number, number, number],
  baseRadius: number,
) {
  const r = baseRadius * Math.min(scale * 0.55, 6.5) + 0.5;
  const [rC, gC, bC] = color;
  const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
  grad.addColorStop(0, `rgba(${rC},${gC},${bC},1)`);
  grad.addColorStop(0.2, `rgba(${rC},${gC},${bC},0.7)`);
  grad.addColorStop(0.45, `rgba(${rC},${gC},${bC},0.2)`);
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();
}

export default function StarWarpBackground({
  speed = 2,
  starCount = 800,
  trailOpacity = 0.15,
  pixelRatioCap = 2,
  colorMode = "dark",
  paused = false,
  className = "",
}: StarWarpBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speedRef = useRef(speed);
  const trailRef = useRef(trailOpacity);
  const dprCapRef = useRef(pixelRatioCap);
  const colorModeRef = useRef(colorMode);
  const pausedRef = useRef(paused);
  const animRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    speedRef.current = speed;
    trailRef.current = trailOpacity;
    dprCapRef.current = pixelRatioCap;
    colorModeRef.current = colorMode;
    pausedRef.current = paused;
  }, [speed, trailOpacity, pixelRatioCap, colorMode, paused]);

  useEffect(() => {
    if (paused) animRef.current?.stop();
    else animRef.current?.start();
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    const light = colorMode === "light";
    const stars: Star[] = Array.from({ length: starCount }, () => spawnStar(light));
    let rafId = 0;
    let animating = false;
    let width = 0;
    let height = 0;
    let bgRgb = readThemeBgRgb();

    const solidBg = () => {
      bgRgb = readThemeBgRgb();
      const [r, g, b] = bgRgb;
      return `rgb(${r}, ${g}, ${b})`;
    };

    const trailBg = (alpha: number) => {
      const [r, g, b] = bgRgb;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCapRef.current);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawStatic = () => {
      ctx.fillStyle = solidBg();
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      for (const star of stars) {
        const p = project(star, cx, cy);
        if (!p) continue;
        if (p.px < -20 || p.px > width + 20 || p.py < -20 || p.py > height + 20) continue;
        drawStar(ctx, p.px, p.py, p.scale, star.color, star.radius);
      }
    };

    const tick = () => {
      if (!animating || pausedRef.current) return;

      const cx = width / 2;
      const cy = height / 2;
      const travel = speedRef.current;

      ctx.fillStyle = trailBg(trailRef.current);
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        star.z -= travel;

        if (star.z <= 0) {
          stars[i] = spawnStar(colorModeRef.current === "light");
          stars[i].z = MAX_DEPTH;
          continue;
        }

        const p = project(star, cx, cy);
        if (!p) continue;
        if (p.px < -30 || p.px > width + 30 || p.py < -30 || p.py > height + 30) continue;

        drawStar(ctx, p.px, p.py, p.scale, star.color, star.radius);
      }

      rafId = requestAnimationFrame(tick);
    };

    const startAnim = () => {
      if (reduced || speed === 0 || animating || pausedRef.current) return;
      animating = true;
      rafId = requestAnimationFrame(tick);
    };

    const stopAnim = () => {
      animating = false;
      cancelAnimationFrame(rafId);
    };

    animRef.current = { start: startAnim, stop: stopAnim };

    resize();
    window.addEventListener("resize", resize);

    if (reduced || speed === 0) {
      drawStatic();
    } else {
      ctx.fillStyle = solidBg();
      ctx.fillRect(0, 0, width, height);
      if (!pausedRef.current) startAnim();
    }

    return () => {
      animRef.current = null;
      stopAnim();
      window.removeEventListener("resize", resize);
    };
  }, [starCount, colorMode, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none fixed inset-0 -z-10 block h-full w-full ${className}`}
      aria-hidden
    />
  );
}
