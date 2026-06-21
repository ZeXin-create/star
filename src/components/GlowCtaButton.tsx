"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { btnPrimary } from "@/lib/ui";

interface GlowCtaButtonProps {
  href: string;
  children: React.ReactNode;
}

/** CTA button with a persistent glow ring and eight star particles
 *  that animate in on hover via CSS transitions — no DOM churn. */
export default function GlowCtaButton({ href, children }: GlowCtaButtonProps) {
  return (
    <Link
      href={href}
      className={`cta-glow-btn glow-button group pointer-events-auto relative mt-12 !px-10 !py-4 !text-base ${btnPrimary}`}
      style={{ "--glow-index": 0 } as CSSProperties}
    >
      {/* Particles are always in the DOM; CSS transitions handle the
          hover reveal so we never create/destroy elements. */}
      {Array.from({ length: 8 }).map((_, i) => (
        <span
          key={i}
          className="cta-particle pointer-events-none absolute text-[10px] text-warm/80"
          style={{
            left: `${15 + i * 10}%`,
            transitionDelay: `${i * 0.05}s`,
          }}
        >
          ✦
        </span>
      ))}
      <span className="relative z-10">{children}</span>
    </Link>
  );
}
