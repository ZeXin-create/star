"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import AlbumImage from "@/components/AlbumImage";
import AuroraFrame from "@/components/AuroraFrame";
import StardustBrushOverlay from "@/components/StardustBrushOverlay";
import PhotoRatingStars from "@/components/PhotoRatingStars";
import SafeText from "@/components/SafeText";
import { useI18n } from "@/components/I18nProvider";
import { assetUrl, type PhotoItem } from "@/lib/api";
import { formatDateTime } from "@/lib/i18n/format";
import { iconBtn } from "@/lib/ui";

interface PhotoLightboxProps {
  photos: PhotoItem[];
  initialIndex: number;
  onClose: () => void;
}

export default function PhotoLightbox({
  photos,
  initialIndex,
  onClose,
}: PhotoLightboxProps) {
  const { locale, tr } = useI18n();
  const [index, setIndex] = useState(initialIndex);
  const [showInfo, setShowInfo] = useState(false);
  const [brushActive, setBrushActive] = useState(false);
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    setIndex(initialIndex);
  }, [initialIndex]);

  useEffect(() => {
    setShowInfo(false);
    setBrushActive(false);
  }, [index]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      if (e.key === "ArrowRight") setIndex((i) => Math.min(photos.length - 1, i + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, photos.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(photos.length - 1, i + 1));
  }, [photos.length]);

  const photo = photos[index];
  if (!photo) return null;

  const hasMeta = photo.taken_at || photo.camera_model || photo.stardust_score != null;
  const imageUrl = assetUrl(photo.display_url);

  return (
    <div className="fixed inset-0 z-lightbox flex flex-col bg-black/95 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <span className="text-sm text-fg-muted">
          {index + 1} / {photos.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          className={`${iconBtn} text-fg-muted hover:bg-white/10`}
          aria-label={tr("photo.closePreview")}
        >
          <X className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center px-4"
        onClick={() => !brushActive && hasMeta && setShowInfo((v) => !v)}
        onTouchStart={(e) => {
          if (brushActive) return;
          touchStart.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (brushActive || touchStart.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStart.current;
          if (dx > 60) goPrev();
          else if (dx < -60) goNext();
          else if (Math.abs(dx) < 8 && hasMeta) setShowInfo((v) => !v);
          touchStart.current = null;
        }}
      >
        <div className="relative h-full max-h-[70vh] w-full max-w-3xl">
          <div
            className={`relative h-full w-full ${brushActive ? "stardust-brush-host" : ""}`}
          >
            <AlbumImage
              src={photo.display_url}
              alt={photo.caption ?? tr("photo.photoAlt")}
              fill
              sizes="100vw"
              className="object-contain"
              priority
            />
            <AuroraFrame imageUrl={imageUrl} className="z-[1]" />
            <StardustBrushOverlay
              active={brushActive}
              onToggle={() => setBrushActive((v) => !v)}
            />
          </div>
        </div>

        {showInfo && hasMeta && (
          <div className="lightbox-info-overlay panel-surface absolute bottom-6 left-1/2 w-[min(92vw,360px)] -translate-x-1/2 rounded-2xl border px-4 py-3 text-left shadow-xl backdrop-blur-xl">
            {photo.taken_at && (
              <p className="text-xs text-fg-muted">
                {tr("photo.takenAt")} {formatDateTime(locale, photo.taken_at)}
              </p>
            )}
            {photo.camera_model && (
              <p className="mt-1 text-xs text-fg-muted">{photo.camera_model}</p>
            )}
            {(photo.stardust_score != null || photo.rating_count) && (
              <div className="mt-2">
                <PhotoRatingStars
                  score={photo.stardust_score}
                  myRating={photo.my_rating}
                  count={photo.rating_count}
                />
              </div>
            )}
          </div>
        )}

        {index > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className={`${iconBtn} absolute left-2 bg-black/40 text-fg sm:left-4`}
            aria-label={tr("photo.prevPhoto")}
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        {index < photos.length - 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className={`${iconBtn} absolute right-2 bg-black/40 text-fg sm:right-4`}
            aria-label={tr("photo.nextPhoto")}
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {photo.caption && (
        <SafeText as="p" className="px-6 py-4 text-center text-sm text-fg-muted">
          {photo.caption}
        </SafeText>
      )}
    </div>
  );
}
