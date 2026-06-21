"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export interface UploadStarStreamHandle {
  launch: () => void;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  hue: number;
  trail: { x: number; y: number }[];
}

const UploadStarStream = forwardRef<UploadStarStreamHandle>(
  function UploadStarStream(_, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const meteorsRef = useRef<Meteor[]>([]);
    const queueRef = useRef(0);
    const rafRef = useRef(0);
    const [mounted, setMounted] = useState(false);
    const reducedMotion = useReducedMotion();

    const spawnMeteor = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const startX = w * (0.15 + Math.random() * 0.7);
      const targetX = w * (0.42 + Math.random() * 0.16);
      const targetY = h * (0.32 + Math.random() * 0.08);

      const dx = targetX - startX;
      const dy = targetY - (h + 20);
      const dist = Math.hypot(dx, dy) || 1;
      const speed = 7 + Math.random() * 3;

      meteorsRef.current.push({
        x: startX,
        y: h + 16,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        life: 0,
        maxLife: dist / speed + 10,
        hue: 260 + Math.random() * 50,
        trail: [],
      });
    };

    const processQueue = () => {
      if (queueRef.current > 0 && meteorsRef.current.length < 6) {
        queueRef.current -= 1;
        spawnMeteor();
      }
    };

    useImperativeHandle(ref, () => ({
      launch: () => {
        queueRef.current += 1;
        processQueue();
      },
    }));

    useEffect(() => {
      setMounted(true);
    }, []);

    useEffect(() => {
      if (reducedMotion) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const resize = () => {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      window.addEventListener("resize", resize);

      const draw = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);

        meteorsRef.current = meteorsRef.current.filter((m) => {
          m.life += 1;
          m.trail.unshift({ x: m.x, y: m.y });
          if (m.trail.length > 14) m.trail.pop();

          m.x += m.vx;
          m.y += m.vy;

          const alpha = Math.max(0, 1 - m.life / m.maxLife);

          for (let i = 0; i < m.trail.length; i++) {
            const t = m.trail[i];
            const trailAlpha = alpha * (1 - i / m.trail.length) * 0.7;
            ctx.beginPath();
            ctx.arc(t.x, t.y, 2.2 - i * 0.1, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${m.hue}, 85%, 75%, ${trailAlpha})`;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(m.x, m.y, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${m.hue}, 90%, 88%, ${alpha})`;
          ctx.shadowBlur = 12;
          ctx.shadowColor = `hsla(${m.hue}, 90%, 70%, ${alpha})`;
          ctx.fill();
          ctx.shadowBlur = 0;

          if (m.life >= m.maxLife) {
            for (let i = 0; i < 8; i++) {
              const angle = (Math.PI * 2 * i) / 8;
              const px = m.x + Math.cos(angle) * (6 + Math.random() * 8);
              const py = m.y + Math.sin(angle) * (6 + Math.random() * 8);
              ctx.beginPath();
              ctx.arc(px, py, 1.2, 0, Math.PI * 2);
              ctx.fillStyle = `hsla(${m.hue}, 80%, 80%, 0.6)`;
              ctx.fill();
            }
            processQueue();
            return false;
          }
          return true;
        });

        if (meteorsRef.current.length === 0 && queueRef.current > 0) {
          processQueue();
        }

        rafRef.current = requestAnimationFrame(draw);
      };

      rafRef.current = requestAnimationFrame(draw);

      return () => {
        window.removeEventListener("resize", resize);
        cancelAnimationFrame(rafRef.current);
      };
    }, [reducedMotion]);

    if (!mounted || reducedMotion) return null;

    return createPortal(
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-[60]"
        aria-hidden
      />,
      document.body,
    );
  },
);

export default UploadStarStream;
