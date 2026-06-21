"use client";

import { useState } from "react";
import AlbumImage from "@/components/AlbumImage";
import PhotoRatingStars from "@/components/PhotoRatingStars";
import { useT } from "@/components/I18nProvider";
import { apiUrl } from "@/lib/api";
import { getVisitorKey } from "@/lib/visitor";
import { glassCardStatic } from "@/lib/ui";

interface SharePhoto {
  id: string;
  display_url: string;
  caption: string | null;
  stardust_score?: number | null;
  rating_count?: number;
  my_rating?: number | null;
}

interface SharePhotoRatingsProps {
  shareId: string;
  photos: SharePhoto[];
  onUpdate: (photos: SharePhoto[]) => void;
}

export default function SharePhotoRatings({
  shareId,
  photos,
  onUpdate,
}: SharePhotoRatingsProps) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const visitorKey = getVisitorKey();

  if (photos.length === 0) return null;

  const handleRate = async (photoId: string, score: number) => {
    const res = await fetch(apiUrl(`/api/share/${shareId}/photos/${photoId}/rate`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ score, visitor_key: visitorKey }),
    });
    if (!res.ok) return;
    const data = await res.json();
    onUpdate(photos.map((p) => (p.id === photoId ? { ...p, ...data.photo } : p)));
  };

  return (
    <div className={`mt-6 w-full max-w-lg ${glassCardStatic} p-4`}>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between text-sm text-fg-muted"
      >
        <span>{t("shareRatings.title")}</span>
        <span className="text-xs text-fg-subtle">
          {expanded ? t("shareRatings.collapse") : t("shareRatings.expand")}
        </span>
      </button>
      {expanded && (
        <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="flex items-center gap-3 rounded-lg bg-[var(--color-surface)] p-2"
            >
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                <AlbumImage src={photo.display_url} alt="" fill sizes="40px" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-fg-muted">
                  {photo.caption ?? t("photo.photoAlt")}
                </p>
                <PhotoRatingStars
                  score={photo.stardust_score}
                  myRating={photo.my_rating}
                  count={photo.rating_count}
                  interactive
                  onRate={(score) => void handleRate(photo.id, score)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
