"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AlbumImage from "@/components/AlbumImage";
import SafeText from "@/components/SafeText";
import { useI18n } from "@/components/I18nProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatDate } from "@/lib/i18n/format";
import { photoSrcForContext } from "@/lib/photo-display";
import type { PhotoItem } from "@/lib/api";

type Phase = "opening" | "reveal" | "exit";

interface MoonlightBoxOverlayProps {
  photo: PhotoItem | null;
  onClose: () => void;
}

export default function MoonlightBoxOverlay({
  photo,
  onClose,
}: MoonlightBoxOverlayProps) {
  const { locale, tr } = useI18n();
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("opening");
  const autoCloseRef = useRef<number | null>(null);
  const revealRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    setPhase("exit");
    window.setTimeout(onClose, 480);
  }, [onClose]);

  useEffect(() => {
    if (!photo) return;

    setPhase("opening");
    revealRef.current = window.setTimeout(
      () => setPhase("reveal"),
      reducedMotion ? 200 : 1400,
    );
    autoCloseRef.current = window.setTimeout(dismiss, reducedMotion ? 6000 : 12000);

    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      if (revealRef.current) window.clearTimeout(revealRef.current);
      if (autoCloseRef.current) window.clearTimeout(autoCloseRef.current);
    };
  }, [photo, dismiss, reducedMotion]);

  if (!photo) return null;

  const dateLabel = formatDate(locale, photo.taken_at ?? photo.updated_at ?? "");

  return (
    <div
      className={`moonlight-overlay fixed inset-0 z-[100] flex items-center justify-center px-4 ${
        phase === "exit" ? "moonlight-overlay-exit" : ""
      }`}
      role="dialog"
      aria-modal
      aria-label={tr("album.moonlightBox")}
      onClick={dismiss}
    >
      <div
        className="moonlight-vignette pointer-events-none absolute inset-0"
        aria-hidden
      />

      {phase === "opening" && (
        <div className="moonlight-opening pointer-events-none flex flex-col items-center gap-4">
          <span className="text-4xl" aria-hidden>
            🌙
          </span>
          <p className="font-serif text-lg tracking-widest text-amber-100/90 sm:text-xl">
            {tr("album.moonlightOpening")}
          </p>
        </div>
      )}

      {(phase === "reveal" || phase === "exit") && (
        <div
          className={`moonlight-reveal relative mx-auto w-full max-w-2xl ${
            phase === "reveal" ? "moonlight-reveal-in" : "moonlight-reveal-out"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="moonlight-caption-lead mb-4 text-center font-serif text-xl tracking-[0.35em] text-amber-100/95 sm:text-2xl">
            {tr("album.moonlightThatDay")}
          </p>
          {dateLabel && (
            <p className="mb-5 text-center text-sm tracking-wide text-warm/60">
              {dateLabel}
            </p>
          )}

          <div
            className={`moonlight-film-frame relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-sm shadow-[0_0_60px_rgba(251,191,36,0.15)] ${
              reducedMotion ? "" : "moonlight-film-shake"
            }`}
          >
            <div className="moonlight-film-photo relative h-full w-full">
              <AlbumImage
                src={photoSrcForContext(photo, "full")}
                alt={photo.caption ?? tr("album.moonlightBox")}
                fill
                sizePreset="lightbox"
                priority
                className="object-cover"
              />
            </div>
            <div
              className="moonlight-scratches pointer-events-none absolute inset-0"
              aria-hidden
            />
            <div
              className="moonlight-grain pointer-events-none absolute inset-0"
              aria-hidden
            />
            <div
              className="moonlight-flicker pointer-events-none absolute inset-0"
              aria-hidden
            />
          </div>

          {photo.caption && (
            <p className="mt-5 text-center text-sm leading-relaxed text-amber-100/75">
              <SafeText>{photo.caption}</SafeText>
            </p>
          )}

          <button
            type="button"
            onClick={dismiss}
            className="mx-auto mt-8 block rounded-full border border-amber-200/25 bg-amber-950/40 px-5 py-2 text-sm text-amber-100/80 transition hover:border-amber-200/45 hover:bg-amber-950/60 hover:text-amber-50"
          >
            {tr("album.moonlightClose")}
          </button>
        </div>
      )}
    </div>
  );
}
