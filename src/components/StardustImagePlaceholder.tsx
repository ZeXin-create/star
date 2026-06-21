"use client";

import { useEffect, useRef } from "react";

interface StardustImagePlaceholderProps {
  dispersing?: boolean;
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  ox: number;
  oy: number;
  size: number;
  alpha: number;
}

export default function StardustImagePlaceholder({
  dispersing = false,
  className = "",
}: StardustImagePlaceholderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number>(0);
  const dispersingRef = useRef(dispersing);

  useEffect(() => {
    dispersingRef.current = dispersing;
  }, [dispersing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const w = rect.width;
      const h = rect.height;
      const count = Math.floor((w * h) / 900);
      const cx = w / 2;
      const cy = h / 2;

      particlesRef.current = Array.from({ length: Math.max(count, 24) }, () => {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.max(w, h) * (0.35 + Math.random() * 0.55);
        const ox = cx + Math.cos(angle) * dist;
        const oy = cy + Math.sin(angle) * dist;
        return {
          x: ox,
          y: oy,
          ox,
          oy,
          tx: cx + (Math.random() - 0.5) * w * 0.55,
          ty: cy + (Math.random() - 0.5) * h * 0.55,
          size: 0.8 + Math.random() * 1.6,
          alpha: 0.25 + Math.random() * 0.55,
        };
      });
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const isDispersing = dispersingRef.current;

      for (const p of particlesRef.current) {
        const speed = isDispersing ? 0.14 : 0.07;
        const targetX = isDispersing ? p.ox : p.tx;
        const targetY = isDispersing ? p.oy : p.ty;

        p.x += (targetX - p.x) * speed;
        p.y += (targetY - p.y) * speed;

        const fade = isDispersing
          ? Math.max(0, p.alpha - 0.018)
          : Math.min(0.85, p.alpha + 0.006);
        p.alpha = fade;

        const hue = 260 + (p.x / Math.max(w, 1)) * 40;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue}, 70%, 72%, ${p.alpha})`;
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      aria-hidden
    />
  );
}
