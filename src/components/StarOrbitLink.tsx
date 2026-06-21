"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  resolveZodiac,
  ZODIAC_LABELS,
  ZODIAC_STARS,
  type ZodiacSign,
} from "@/lib/zodiac";

interface StarOrbitLinkProps {
  fromName: string;
  toName: string;
  fromBirthday?: string | null;
  toBirthday?: string | null;
  onComplete?: () => void;
}

function ConstellationGlyph({
  sign,
  className,
  mirrored,
}: {
  sign: ZodiacSign;
  className?: string;
  mirrored?: boolean;
}) {
  const { points, edges } = ZODIAC_STARS[sign];

  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      aria-hidden
      style={mirrored ? { transform: "scaleX(-1)" } : undefined}
    >
      {edges.map(([a, b], i) => {
        const p1 = points[a];
        const p2 = points[b];
        return (
          <line
            key={`e-${i}`}
            className="constellation-edge"
            x1={p1[0]}
            y1={p1[1]}
            x2={p2[0]}
            y2={p2[1]}
            stroke="rgba(196,181,253,0.55)"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
        );
      })}
      {points.map(([x, y], i) => (
        <circle
          key={`s-${i}`}
          className="constellation-star"
          cx={x}
          cy={y}
          r="1.2"
          fill="rgba(251,191,36,0.95)"
        />
      ))}
    </svg>
  );
}

function StarAvatar({ name, side }: { name: string; side: "left" | "right" }) {
  const initial = (name.trim()[0] ?? "✦").toUpperCase();

  return (
    <div
      className={`star-orbit-avatar star-orbit-avatar-${side} flex h-14 w-14 items-center justify-center rounded-full border border-violet-400/40 bg-violet-500/20 text-lg font-medium text-accent shadow-[0_0_24px_rgba(167,139,250,0.45)] sm:h-16 sm:w-16 sm:text-xl`}
      aria-hidden
    >
      {initial}
    </div>
  );
}

export default function StarOrbitLink({
  fromName,
  toName,
  fromBirthday,
  toBirthday,
  onComplete,
}: StarOrbitLinkProps) {
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<"draw" | "merge" | "nova" | "fade">("draw");
  const [visible, setVisible] = useState(true);

  const fromSign = useMemo(
    () => resolveZodiac(fromBirthday, fromName),
    [fromBirthday, fromName],
  );
  const toSign = useMemo(() => resolveZodiac(toBirthday, toName), [toBirthday, toName]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("merge"), 1600);
    const t2 = setTimeout(() => setPhase("nova"), 2800);
    const t3 = setTimeout(() => setPhase("fade"), 3400);
    const t4 = setTimeout(() => setVisible(false), 4000);
    const t5 = setTimeout(() => onComplete?.(), 4300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [onComplete]);

  if (!mounted) return null;

  return createPortal(
    <div
      className={`star-orbit-overlay pointer-events-none fixed inset-0 z-[100] transition-opacity duration-500 ${
        visible ? "opacity-100" : "opacity-0"
      } ${phase === "fade" ? "opacity-0" : ""}`}
      aria-live="polite"
      aria-label={`${fromName} 与 ${toName} 星座连线`}
    >
      <div
        className={`absolute left-[18%] top-1/2 -translate-y-1/2 transition-all duration-700 sm:left-[24%] ${
          phase === "merge" || phase === "nova" || phase === "fade"
            ? "left-[42%] opacity-0 sm:left-[44%]"
            : ""
        }`}
      >
        <ConstellationGlyph
          sign={fromSign}
          className="constellation-glyph constellation-glyph-left mx-auto mb-2 h-14 w-14 sm:h-16 sm:w-16"
        />
        <StarAvatar name={fromName} side="left" />
        <p className="mt-2 text-center text-[10px] text-fg-muted sm:text-xs">
          {fromName}
        </p>
        <p className="text-center text-[9px] text-accent/50">{ZODIAC_LABELS[fromSign]}</p>
      </div>

      <div
        className={`absolute right-[18%] top-1/2 -translate-y-1/2 transition-all duration-700 sm:right-[24%] ${
          phase === "merge" || phase === "nova" || phase === "fade"
            ? "right-[42%] opacity-0 sm:right-[44%]"
            : ""
        }`}
      >
        <ConstellationGlyph
          sign={toSign}
          mirrored
          className="constellation-glyph constellation-glyph-right mx-auto mb-2 h-14 w-14 sm:h-16 sm:w-16"
        />
        <StarAvatar name={toName} side="right" />
        <p className="mt-2 text-center text-[10px] text-fg-muted sm:text-xs">{toName}</p>
        <p className="text-center text-[9px] text-accent/50">{ZODIAC_LABELS[toSign]}</p>
      </div>

      <svg
        className="star-orbit-svg absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="star-orbit-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(167,139,250,0.2)" />
            <stop offset="50%" stopColor="rgba(244,114,182,0.9)" />
            <stop offset="100%" stopColor="rgba(167,139,250,0.2)" />
          </linearGradient>
          <filter id="star-orbit-glow">
            <feGaussianBlur stdDeviation="0.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          className="star-orbit-path"
          d="M 28 50 C 42 32, 58 68, 72 50"
          fill="none"
          stroke="url(#star-orbit-gradient)"
          strokeWidth="0.35"
          strokeLinecap="round"
          filter="url(#star-orbit-glow)"
        />
        <circle
          className={`star-orbit-spark ${phase === "nova" ? "star-orbit-nova" : ""}`}
          cx="50"
          cy="50"
          r={phase === "nova" || phase === "fade" ? "2.2" : "0.8"}
          fill="rgba(251,191,36,0.95)"
        />
      </svg>

      {(phase === "nova" || phase === "fade") && (
        <div className="star-orbit-nova-burst pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <span className="text-3xl text-warm">✦</span>
        </div>
      )}
    </div>,
    document.body,
  );
}
