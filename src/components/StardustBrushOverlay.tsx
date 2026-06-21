"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { iconBtn } from "@/lib/ui";

interface StardustBrushOverlayProps {
  active: boolean;
  onToggle: () => void;
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

const BRUSH_RADIUS = 28;
const PARTICLE_LIFE = 90;

export default function StardustBrushOverlay({
  active,
  onToggle,
  className = "",
}: StardustBrushOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLCanvasElement>(null);
  const particleRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const drawingRef = useRef(false);
  const rafRef = useRef(0);
  const coverageRef = useRef(0);

  const resizeCanvases = useCallback(() => {
    const container = containerRef.current;
    const mask = maskRef.current;
    const particles = particleRef.current;
    if (!container || !mask || !particles) return;

    const w = container.clientWidth;
    const h = container.clientHeight;
    mask.width = w;
    mask.height = h;
    particles.width = w;
    particles.height = h;

    const ctx = mask.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
    }
    particlesRef.current = [];
    coverageRef.current = 0;
  }, []);

  useEffect(() => {
    if (!active) return;
    resizeCanvases();
    const ro = new ResizeObserver(resizeCanvases);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [active, resizeCanvases]);

  const spawnParticles = useCallback((x: number, y: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.4 + Math.random() * 1.6;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        life: PARTICLE_LIFE,
        size: 1 + Math.random() * 2.5,
      });
    }
  }, []);

  const paintBrush = useCallback(
    (x: number, y: number) => {
      const mask = maskRef.current;
      if (!mask) return;
      const ctx = mask.getContext("2d");
      if (!ctx) return;

      const grad = ctx.createRadialGradient(x, y, 0, x, y, BRUSH_RADIUS);
      grad.addColorStop(0, "rgba(255,255,255,0.55)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, BRUSH_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      spawnParticles(x, y, 4);
    },
    [spawnParticles],
  );

  const localPoint = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: clientX - rect.left, y: clientY - rect.top };
  }, []);

  useEffect(() => {
    if (!active) return;

    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const canvas = particleRef.current;
      const mask = maskRef.current;
      if (!canvas || !mask) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const next: Particle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy -= 0.02;
        p.life -= 1;
        if (p.life <= 0) continue;
        next.push(p);

        const alpha = Math.min(1, p.life / PARTICLE_LIFE);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(196,181,253,${alpha * 0.85})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251,191,36,${alpha})`;
        ctx.fill();
      }
      particlesRef.current = next;

      // Sample mask coverage periodically
      if (mask.width > 0 && performance.now() % 600 < 16) {
        const mctx = mask.getContext("2d");
        if (mctx) {
          const sample = mctx.getImageData(0, 0, mask.width, mask.height).data;
          let lit = 0;
          for (let i = 3; i < sample.length; i += 16) {
            if (sample[i] > 8) lit += 1;
          }
          coverageRef.current = lit / (sample.length / 16);
        }
      }

      const container = containerRef.current;
      if (container) {
        const cov = Math.min(1, coverageRef.current * 2.5);
        container.style.setProperty("--stardust-coverage", String(cov));
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!active) return;
    drawingRef.current = true;
    const pt = localPoint(e.clientX, e.clientY);
    if (pt) paintBrush(pt.x, pt.y);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!active || !drawingRef.current) return;
    const pt = localPoint(e.clientX, e.clientY);
    if (pt) paintBrush(pt.x, pt.y);
  };

  const onPointerUp = () => {
    drawingRef.current = false;
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`stardust-brush-layer absolute inset-0 ${active ? "pointer-events-auto" : "pointer-events-none"} ${className}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <canvas
          ref={maskRef}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          aria-hidden
        />
        <canvas
          ref={particleRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        />
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`${iconBtn} absolute right-14 top-0 z-10 transition ${
          active
            ? "bg-violet-500/30 text-accent ring-1 ring-violet-400/50"
            : "text-fg-muted hover:bg-white/10 hover:text-fg"
        }`}
        aria-label={active ? "关闭星尘笔刷" : "开启星尘笔刷"}
        title="星尘笔刷 — 涂抹让回忆化作星尘"
      >
        <Sparkles className="h-5 w-5" strokeWidth={1.5} />
      </button>
    </>
  );
}
