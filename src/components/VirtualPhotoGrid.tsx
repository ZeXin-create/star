"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AlbumImage from "@/components/AlbumImage";
import PhotoRatingStars from "@/components/PhotoRatingStars";
import SafeText from "@/components/SafeText";
import { photoThumbUrl } from "@/lib/photo-display";
import type { PhotoItem } from "@/lib/api";
import PhotoGridSkeleton from "@/components/PhotoGridSkeleton";

const COLS = 3;
const ROW_HEIGHT = 196;
const OVERSCAN = 2;

interface VirtualPhotoGridProps {
  photos: PhotoItem[];
  isLoading?: boolean;
  multiSelectMode: boolean;
  selectedIds: Set<string>;
  dissolvingIds: Set<string>;
  onPhotoClick: (index: number, photoId: string) => void;
  onLongPressStart: (photo: PhotoItem, index: number) => void;
  onClearLongPress: () => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDragEnd: () => void;
  onRate: (photoId: string, score: number) => void;
}

export default function VirtualPhotoGrid({
  photos,
  isLoading = false,
  multiSelectMode,
  selectedIds,
  dissolvingIds,
  onPhotoClick,
  onLongPressStart,
  onClearLongPress,
  onDragStart,
  onDragOver,
  onDragEnd,
  onRate,
}: VirtualPhotoGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(600);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      setViewportHeight(el.clientHeight || 600);
    });
    ro.observe(el);
    setViewportHeight(el.clientHeight || 600);

    const onScroll = () => setScrollTop(el.scrollTop);
    el.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  const rowCount = Math.ceil(photos.length / COLS);
  const totalHeight = rowCount * ROW_HEIGHT;

  if (isLoading && photos.length === 0) {
    return (
      <div className="max-h-[70vh] overflow-y-auto overscroll-contain pr-1">
        <PhotoGridSkeleton count={9} />
      </div>
    );
  }

  const startRow = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endRow = Math.min(
    rowCount,
    Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + OVERSCAN,
  );

  const visibleRows = [];
  for (let row = startRow; row < endRow; row += 1) {
    visibleRows.push(row);
  }

  return (
    <div
      ref={containerRef}
      className="max-h-[70vh] overflow-y-auto overscroll-contain pr-1"
    >
      <div style={{ height: totalHeight, position: "relative" }}>
        {visibleRows.map((row) => (
          <div
            key={row}
            className="absolute inset-x-0 grid grid-cols-2 gap-3 sm:grid-cols-3"
            style={{ top: row * ROW_HEIGHT, height: ROW_HEIGHT }}
          >
            {Array.from({ length: COLS }).map((_, col) => {
              const index = row * COLS + col;
              if (index >= photos.length) return <div key={col} />;
              const photo = photos[index];
              const selected = selectedIds.has(photo.id);

              return (
                <div
                  key={photo.id}
                  id={`photo-cell-${photo.id}`}
                  className={`photo-grid-item overflow-hidden rounded-2xl border bg-white/5 transition-all duration-300 ${
                    selected ? "photo-selected-gold" : "border-white/10"
                  } ${dissolvingIds.has(photo.id) ? "photo-dissolving" : ""}`}
                >
                  <div
                    draggable={!multiSelectMode}
                    onDragStart={() => onDragStart(index)}
                    onDragOver={(e) => onDragOver(e, index)}
                    onDragEnd={onDragEnd}
                    onClick={() => onPhotoClick(index, photo.id)}
                    onTouchStart={() => onLongPressStart(photo, index)}
                    onTouchEnd={onClearLongPress}
                    onTouchMove={onClearLongPress}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      onLongPressStart(photo, index);
                    }}
                    className="relative aspect-square cursor-pointer"
                  >
                    <AlbumImage
                      src={photoThumbUrl(photo.display_url, photo.thumb_url)}
                      alt={photo.caption ?? ""}
                      className="h-full w-full object-cover"
                      sizePreset="grid"
                    />
                    {multiSelectMode && (
                      <span className="absolute left-2 top-2 rounded-full bg-black/50 p-1">
                        {selected ? (
                          <span className="text-xs text-warm">✓</span>
                        ) : (
                          <span className="text-xs text-fg-subtle">○</span>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                    {photo.caption ? (
                      <SafeText className="truncate text-[10px] text-fg-muted">
                        {photo.caption}
                      </SafeText>
                    ) : (
                      <span className="truncate text-[10px] text-fg-subtle">—</span>
                    )}
                    <PhotoRatingStars
                      score={photo.stardust_score}
                      myRating={photo.my_rating}
                      count={photo.rating_count}
                      interactive
                      onRate={(score) => onRate(photo.id, score)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
