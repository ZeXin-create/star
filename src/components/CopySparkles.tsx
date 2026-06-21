"use client";

import { useEffect, useState } from "react";

interface Sparkle {
  id: number;
  x: number;
  delay: number;
  duration: number;
  size: number;
}

interface CopySparklesProps {
  trigger: number;
}

export default function CopySparkles({ trigger }: CopySparklesProps) {
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);

  useEffect(() => {
    if (trigger === 0) return;

    const batch: Sparkle[] = Array.from({ length: 12 }, (_, i) => ({
      id: trigger * 100 + i,
      x: 10 + Math.random() * 80,
      delay: Math.random() * 0.3,
      duration: 1.2 + Math.random() * 0.6,
      size: 10 + Math.random() * 8,
    }));

    setSparkles(batch);
    const t = setTimeout(() => setSparkles([]), 2000);
    return () => clearTimeout(t);
  }, [trigger]);

  if (sparkles.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-32 overflow-hidden">
      {sparkles.map((s) => (
        <span
          key={s.id}
          className="copy-sparkle absolute text-accent/80"
          style={{
            left: `${s.x}%`,
            fontSize: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}
