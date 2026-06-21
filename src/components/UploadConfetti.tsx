"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  hue: number;
  life: number;
  maxLife: number;
}

interface UploadConfettiProps {
  active: boolean;
  onComplete?: () => void;
}

export default function UploadConfetti({ active, onComplete }: UploadConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const piecesRef = useRef<ConfettiPiece[]>([]);
  const rafRef = useRef(0);
  const [mounted, setMounted] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!active) return;

    if (reducedMotion) {
      onComplete?.();
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    piecesRef.current = Array.from({ length: 90 }, () => ({
      x: w * (0.2 + Math.random() * 0.6),
      y: -8 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 1.2 + Math.random() * 2.8,
      w: 1.2 + Math.random() * 2.2,
      h: 6 + Math.random() * 10,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.18,
      hue: 260 + Math.random() * 80,
      life: 0,
      maxLife: 140 + Math.random() * 60,
    }));

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;

      for (const p of piecesRef.current) {
        p.life += 1;
        p.vy += 0.018;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (alpha <= 0) continue;
        alive += 1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = `hsla(${p.hue}, 85%, 72%, ${alpha * 0.85})`;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (alive > 0) {
        rafRef.current = requestAnimationFrame(draw);
      } else {
        onComplete?.();
      }
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, onComplete, reducedMotion]);

  if (!mounted || !active || reducedMotion) return null;

  return createPortal(
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[120]"
      aria-hidden
    />,
    document.body,
  );
}
