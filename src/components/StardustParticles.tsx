"use client";

import { useEffect, useRef } from "react";
import { fpsMonitor } from "@/lib/fps-monitor";

interface StardustParticlesProps {
  className?: string;
  /** Flip burst: direction + monotonic tick to trigger */
  flipBurst?: { direction: "next" | "prev"; tick: number } | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export default function StardustParticles({
  className = "",
  flipBurst = null,
}: StardustParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const baseCountRef = useRef(0);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const rafRef = useRef(0);
  const lastFlipTick = useRef(0);
  const lastFpsAdjust = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const spawnParticles = (count: number) => {
      particlesRef.current = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25 - 0.08,
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.5 + 0.2,
      }));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;

      const count = Math.min(80, Math.floor((canvas.width * canvas.height) / 12000));
      baseCountRef.current = count;
      spawnParticles(count);
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const animate = () => {
      if (!canvas.width) {
        rafRef.current = requestAnimationFrame(animate);
        return;
      }

      fpsMonitor?.tick();

      const now = performance.now();
      if (fpsMonitor && now - lastFpsAdjust.current > 900) {
        lastFpsAdjust.current = now;
        const target = fpsMonitor.scaledCount(baseCountRef.current, 12);
        if (target !== particlesRef.current.length) {
          spawnParticles(target);
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const mouse = mouseRef.current;

      for (const p of particlesRef.current) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 100 && dist > 0) {
          const force = (100 - dist) / 100;
          p.vx += (dx / dist) * force * 0.6;
          p.vy += (dy / dist) * force * 0.6;
        }

        p.vx *= 0.98;
        p.vy *= 0.98;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${p.alpha})`;
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove);
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, []);

  useEffect(() => {
    if (!flipBurst || flipBurst.tick === lastFlipTick.current) return;
    lastFlipTick.current = flipBurst.tick;

    const dir = flipBurst.direction === "next" ? -1 : 1;
    for (const p of particlesRef.current) {
      p.vx += dir * (2 + Math.random() * 2);
      p.vy += (Math.random() - 0.5) * 1.5;
    }
  }, [flipBurst]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 -z-[1] ${className}`}
      aria-hidden
    />
  );
}
