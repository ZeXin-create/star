"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import AlbumImage from "@/components/AlbumImage";
import { useT } from "@/components/I18nProvider";
import type { Locale } from "@/lib/i18n";
import { assetUrl, type TimeCapsule } from "@/lib/api";
import { formatDate } from "@/lib/i18n/format";
import { btnPrimary, glassCardStatic } from "@/lib/ui";

interface Shard {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  delay: number;
}

interface TimeCapsuleShatterOverlayProps {
  capsule: TimeCapsule | null;
  locale: Locale;
  onClose: () => void;
}

export default function TimeCapsuleShatterOverlay({
  capsule,
  locale,
  onClose,
}: TimeCapsuleShatterOverlayProps) {
  const t = useT();
  const [phase, setPhase] = useState<"shatter" | "reveal" | "exit">("shatter");
  const [shards, setShards] = useState<Shard[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!capsule) return;
    setPhase("shatter");
    const next = Array.from({ length: 24 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.5;
      const speed = 40 + Math.random() * 80;
      return {
        id: i,
        x: 50,
        y: 42,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed + 20,
        rot: Math.random() * 720 - 360,
        delay: i * 0.012,
      };
    });
    setShards(next);
    const revealTimer = setTimeout(() => setPhase("reveal"), 900);
    return () => clearTimeout(revealTimer);
  }, [capsule]);

  if (!mounted || !capsule) return null;

  const thumb = capsule.photo_display_url ?? capsule.image_url;
  const handleClose = () => {
    setPhase("exit");
    setTimeout(onClose, 420);
  };

  return createPortal(
    <div
      className={`time-capsule-overlay fixed inset-0 z-[120] flex items-center justify-center px-4 ${
        phase === "exit" ? "time-capsule-overlay-exit" : ""
      }`}
      role="dialog"
      aria-modal
      aria-label={t("timeCapsule.opening")}
    >
      <div
        className="time-capsule-vignette pointer-events-none absolute inset-0"
        aria-hidden
      />

      {phase === "shatter" && (
        <div className="pointer-events-none relative h-48 w-48" aria-hidden>
          <div className="time-capsule-sealed absolute inset-0 flex items-center justify-center">
            <span className="text-6xl">💊</span>
          </div>
          {shards.map((s) => (
            <span
              key={s.id}
              className="time-capsule-shard absolute text-lg text-warm/90"
              style={
                {
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  "--dx": `${s.dx}px`,
                  "--dy": `${s.dy}px`,
                  "--rot": `${s.rot}deg`,
                  animationDelay: `${s.delay}s`,
                } as CSSProperties
              }
            >
              ✦
            </span>
          ))}
        </div>
      )}

      {(phase === "reveal" || phase === "exit") && (
        <div
          className={`time-capsule-reveal relative mx-auto w-full max-w-lg ${
            phase === "reveal" ? "time-capsule-reveal-in" : "time-capsule-reveal-out"
          }`}
        >
          <div className={`p-6 ${glassCardStatic}`}>
            <p className="type-mono text-xs text-warm/70">
              {formatDate(locale, capsule.created_at, { month: "long" })}
              {" → "}
              {formatDate(locale, capsule.unlock_at, { month: "long" })}
            </p>
            <h2 className="type-title mt-2 text-fg">{capsule.title}</h2>
            {capsule.body && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-fg-muted">
                {capsule.body}
              </p>
            )}
            {thumb && (
              <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
                <div className="relative aspect-video w-full">
                  <AlbumImage src={assetUrl(thumb)} alt="" fill sizes="512px" />
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleClose}
              className={`${btnPrimary} mt-6 w-full`}
            >
              {t("timeCapsule.closeLetter")}
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
