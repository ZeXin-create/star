"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

interface Particle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  delay: number;
}

let burstId = 0;

interface RatingStardustProps {
  burst: { x: number; y: number; id: number } | null;
}

export default function RatingStardust({ burst }: RatingStardustProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!burst) return;

    const next = Array.from({ length: 14 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
      const speed = 18 + Math.random() * 28;
      return {
        id: burst.id * 100 + i,
        x: burst.x,
        y: burst.y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed + 8,
        delay: i * 0.015,
      };
    });

    setParticles(next);
    const timer = setTimeout(() => setParticles([]), 700);
    return () => clearTimeout(timer);
  }, [burst]);

  if (!mounted || particles.length === 0) return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[130]" aria-hidden>
      {particles.map((p) => (
        <span
          key={p.id}
          className="rating-stardust-particle absolute text-[10px] text-warm"
          style={
            {
              left: p.x,
              top: p.y,
              "--dx": `${p.dx}px`,
              "--dy": `${p.dy}px`,
              animationDelay: `${p.delay}s`,
            } as CSSProperties
          }
        >
          ✦
        </span>
      ))}
    </div>,
    document.body,
  );
}

export function useRatingStardust() {
  const [burst, setBurst] = useState<{ x: number; y: number; id: number } | null>(null);

  const trigger = (clientX: number, clientY: number) => {
    burstId += 1;
    setBurst({ x: clientX, y: clientY, id: burstId });
  };

  return { burst, trigger };
}
