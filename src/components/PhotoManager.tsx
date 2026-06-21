"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckSquare, Download, Square, Trash2, Type } from "lucide-react";
import AlbumImage from "@/components/AlbumImage";
import Modal from "@/components/Modal";
import PhotoLightbox from "@/components/PhotoLightbox";
import PhotoContextMenu from "@/components/PhotoContextMenu";
import PhotoRatingStars from "@/components/PhotoRatingStars";
import SafeText from "@/components/SafeText";
import VirtualPhotoGrid from "@/components/VirtualPhotoGrid";
import PhotoGridSkeleton from "@/components/PhotoGridSkeleton";
import { apiFetch, assetUrl, type PhotoItem } from "@/lib/api";
import {
  hapticLongPressConfirm,
  hapticLongPressStart,
  hapticSuccess,
} from "@/lib/haptic";
import { playUiClick } from "@/lib/ui-sound";
import { stellarToast } from "@/lib/toast";
import { btnGhost, btnPrimary, btnSecondary, glassCardStatic, inputBase } from "@/lib/ui";
import FlowField from "@/components/FlowField";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";

const VIRTUAL_THRESHOLD = 20;

interface PhotoManagerProps {
  albumId: string;
  photos: PhotoItem[];
  onChange: (photos: PhotoItem[]) => void;
  focusPhotoId?: string | null;
  isLoading?: boolean;
}

export default function PhotoManager({
  albumId,
  photos,
  onChange,
  focusPhotoId,
  isLoading = false,
}: PhotoManagerProps) {
  const t = useT();
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [dissolvingIds, setDissolvingIds] = useState<Set<string>>(new Set());
  const [batchCaptionOpen, setBatchCaptionOpen] = useState(false);
  const [batchCaption, setBatchCaption] = useState("");
  const [isBatchWorking, setIsBatchWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    photo: PhotoItem;
    index: number;
  } | null>(null);
  const photosRef = useRef(photos);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [undoRating, setUndoRating] = useState<{
    photoId: string;
    prevRating: number | null;
  } | null>(null);

  useEffect(() => {
    if (!focusPhotoId) return;
    const idx = photos.findIndex((p) => p.id === focusPhotoId);
    if (idx < 0) return;
    setLightboxIndex(idx);
    requestAnimationFrame(() => {
      document
        .getElementById(`photo-cell-${focusPhotoId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [focusPhotoId, photos]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exitMultiSelect = () => {
    setMultiSelectMode(false);
    setSelectedIds(new Set());
  };

  const handlePhotoClick = (index: number, photoId: string) => {
    if (multiSelectMode) {
      toggleSelect(photoId);
      return;
    }
    setLightboxIndex(index);
  };

  const openContextMenu = (photo: PhotoItem, index: number) => {
    hapticLongPressConfirm();
    setContextMenu({ photo, index });
  };

  const handleLongPressStart = (photo: PhotoItem, index: number) => {
    hapticLongPressStart();
    longPressTimer.current = setTimeout(() => {
      openContextMenu(photo, index);
    }, 450);
  };

  const clearLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleDelete = async (photoIds: string[]) => {
    if (photoIds.length === 0) return;
    const msg =
      photoIds.length === 1
        ? t("photo.deleteConfirmOne")
        : formatMessage(t("photo.deleteConfirmMany"), { count: photoIds.length });
    if (!confirm(msg)) return;

    setDissolvingIds(new Set(photoIds));
    setError(null);
    hapticSuccess(30);
    await new Promise((r) => setTimeout(r, 450));

    const { error: apiError } = await apiFetch("/api/photos/batch-delete", {
      method: "POST",
      body: JSON.stringify({ photo_ids: photoIds }),
    });

    if (apiError) {
      setError(apiError);
      setDissolvingIds(new Set());
      return;
    }

    onChange(photos.filter((p) => !photoIds.includes(p.id)));
    setDissolvingIds(new Set());
    setSelectedIds(new Set());
    if (photoIds.length > 1) exitMultiSelect();
  };

  const handleBatchCaption = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setIsBatchWorking(true);
    const { error: apiError } = await apiFetch("/api/photos/batch-caption", {
      method: "PATCH",
      body: JSON.stringify({
        photo_ids: ids,
        caption: batchCaption.trim(),
      }),
    });
    setIsBatchWorking(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    const caption = batchCaption.trim() || null;
    onChange(photos.map((p) => (ids.includes(p.id) ? { ...p, caption } : p)));
    setBatchCaptionOpen(false);
    setBatchCaption("");
    exitMultiSelect();
    playUiClick("save");
    stellarToast.settingsSaved();
  };

  const handleBatchDownload = () => {
    const ids = Array.from(selectedIds);
    ids.forEach((id, i) => {
      const photo = photos.find((p) => p.id === id);
      if (!photo) return;
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = assetUrl(photo.original_url);
        a.download = `stellar-${id.slice(0, 8)}.jpg`;
        a.target = "_blank";
        a.rel = "noopener";
        a.click();
      }, i * 200);
    });
  };

  const handleRate = async (photoId: string, score: number) => {
    const prevRating = photos.find((p) => p.id === photoId)?.my_rating ?? null;

    const {
      data,
      error: apiError,
      queued,
    } = await apiFetch<{ photo: PhotoItem }>(`/api/photos/${photoId}/rate`, {
      method: "POST",
      body: JSON.stringify({ score }),
    });
    if (queued) {
      onChange(photos.map((p) => (p.id === photoId ? { ...p, my_rating: score } : p)));
      stellarToast.info(t("photo.offlineSaved"));
      return;
    }
    if (apiError || !data?.photo) {
      setError(apiError ?? t("photo.rateFailed"));
      return;
    }
    onChange(photos.map((p) => (p.id === photoId ? { ...p, ...data.photo } : p)));

    setUndoRating({ photoId, prevRating });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoRating(null), 10_000);
  };

  const handleUndoRating = async () => {
    if (!undoRating) return;
    const { photoId } = undoRating;
    const {
      data,
      error: apiError,
      queued,
    } = await apiFetch<{ photo: PhotoItem }>(`/api/photos/${photoId}/rate`, {
      method: "DELETE",
    });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndoRating(null);
    if (queued) {
      onChange(
        photos.map((p) =>
          p.id === photoId ? { ...p, my_rating: undoRating.prevRating } : p,
        ),
      );
      return;
    }
    if (apiError || !data?.photo) {
      setError(apiError ?? t("photo.undoFailed"));
      return;
    }
    onChange(photos.map((p) => (p.id === photoId ? { ...p, ...data.photo } : p)));
  };

  const persistOrder = useCallback(
    async (ordered: PhotoItem[]) => {
      setIsReordering(true);
      setError(null);
      const { error: apiError } = await apiFetch("/api/photos/reorder", {
        method: "POST",
        body: JSON.stringify({
          album_id: albumId,
          photo_ids: ordered.map((p) => p.id),
        }),
      });
      if (apiError) setError(apiError);
      setIsReordering(false);
    },
    [albumId],
  );

  const handleDragStart = (index: number) => {
    if (multiSelectMode) return;
    setDragIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (multiSelectMode || dragIndex === null || dragIndex === index) return;
    const next = [...photos];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(index, 0, moved);
    setDragIndex(index);
    onChange(next);
  };

  const handleDragEnd = () => {
    if (dragIndex !== null && !multiSelectMode) {
      persistOrder(photosRef.current);
    }
    setDragIndex(null);
  };

  if (photos.length === 0) return null;

  const selectedCount = selectedIds.size;

  return (
    <>
      <div className={`w-full max-w-lg p-4 ${glassCardStatic}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-fg-muted">
            {multiSelectMode
              ? formatMessage(t("photo.selectedCount"), { count: selectedCount })
              : t("photo.gridHint")}
            {isReordering && (
              <span className="ml-2 text-fg-subtle">{t("photo.savingOrder")}</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              if (multiSelectMode) exitMultiSelect();
              else setMultiSelectMode(true);
            }}
            className={`${btnGhost} !px-2 !py-1 !text-xs`}
          >
            {multiSelectMode ? (
              t("photo.cancelMultiSelect")
            ) : (
              <>
                <CheckSquare className="mr-1 inline h-4 w-4" strokeWidth={1.5} />
                {t("photo.multiSelect")}
              </>
            )}
          </button>
        </div>

        {multiSelectMode && selectedCount > 0 && (
          <div className="mb-3 flex flex-wrap gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-2">
            <button
              type="button"
              onClick={() => setBatchCaptionOpen(true)}
              className={`${btnSecondary} !px-3 !py-1.5 !text-xs`}
            >
              <Type className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.5} />
              {t("photo.batchCaption")}
            </button>
            <button
              type="button"
              onClick={handleBatchDownload}
              className={`${btnSecondary} !px-3 !py-1.5 !text-xs`}
            >
              <Download className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.5} />
              {t("photo.download")}
            </button>
            <button
              type="button"
              onClick={() => void handleDelete(Array.from(selectedIds))}
              className={`${btnGhost} !bg-rose-600/80 !px-3 !py-1.5 !text-xs !text-fg hover:!bg-rose-500`}
            >
              <Trash2 className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.5} />
              {t("photo.delete")}
            </button>
          </div>
        )}

        {undoRating && (
          <div className="mb-3 flex items-center justify-between rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2">
            <span className="text-xs text-warm/80">{t("photo.ratingSubmitted")}</span>
            <button
              type="button"
              onClick={() => void handleUndoRating()}
              className={`${btnGhost} !px-2 !py-0.5 !text-xs text-warm`}
            >
              {t("photo.undo")}
            </button>
          </div>
        )}

        {photos.length > VIRTUAL_THRESHOLD ? (
          <VirtualPhotoGrid
            photos={photos}
            isLoading={isLoading}
            multiSelectMode={multiSelectMode}
            selectedIds={selectedIds}
            dissolvingIds={dissolvingIds}
            onPhotoClick={handlePhotoClick}
            onLongPressStart={handleLongPressStart}
            onClearLongPress={clearLongPress}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onRate={(photoId, score) => void handleRate(photoId, score)}
          />
        ) : isLoading && photos.length === 0 ? (
          <PhotoGridSkeleton count={6} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo, index) => {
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
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    onClick={() => handlePhotoClick(index, photo.id)}
                    onTouchStart={() => handleLongPressStart(photo, index)}
                    onTouchEnd={clearLongPress}
                    onTouchMove={clearLongPress}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      openContextMenu(photo, index);
                    }}
                    className={`group relative aspect-square ${
                      multiSelectMode
                        ? "cursor-pointer"
                        : "cursor-grab active:cursor-grabbing"
                    } ${dragIndex === index ? "photo-grid-item--dragging" : ""}`}
                  >
                    <AlbumImage
                      src={photo.display_url}
                      alt={photo.caption ?? t("photo.photoAlt")}
                      fill
                      sizes="(max-width: 640px) 45vw, 160px"
                      className="pointer-events-none transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="photo-light-overlay pointer-events-none absolute inset-0" />

                    {multiSelectMode && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-black/50 p-0.5">
                        {selected ? (
                          <CheckSquare className="h-4 w-4 text-warm" strokeWidth={1.5} />
                        ) : (
                          <Square className="h-4 w-4 text-fg-muted" strokeWidth={1.5} />
                        )}
                      </span>
                    )}

                    {!multiSelectMode && (
                      <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-black/70 to-transparent p-1.5 opacity-0 transition group-hover:opacity-100">
                        <span className="text-[10px] text-fg-muted">{index + 1}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDelete([photo.id]);
                          }}
                          className={`${btnGhost} !rounded-lg !bg-rose-600/90 !px-1.5 !py-0.5 !text-[10px] !text-fg hover:!bg-rose-500`}
                        >
                          {t("photo.deleteShort")}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between px-2 py-1.5">
                    <PhotoRatingStars
                      score={photo.stardust_score}
                      myRating={photo.my_rating}
                      count={photo.rating_count}
                      interactive
                      onRate={(score) => void handleRate(photo.id, score)}
                    />
                  </div>

                  {photo.caption && (
                    <SafeText
                      as="p"
                      className="truncate px-2 pb-1.5 text-[10px] text-fg-muted"
                    >
                      {photo.caption}
                    </SafeText>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={photos}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      <Modal
        isOpen={batchCaptionOpen}
        onClose={() => setBatchCaptionOpen(false)}
        maxWidth="max-w-sm"
      >
        <h3 className="font-serif text-lg text-fg">{t("photo.batchCaptionTitle")}</h3>
        <p className="mt-1 text-sm text-fg-muted">
          {formatMessage(t("photo.batchCaptionDesc"), { count: selectedCount })}
        </p>
        <FlowField className="mt-4">
          <input
            type="text"
            value={batchCaption}
            onChange={(e) => setBatchCaption(e.target.value)}
            maxLength={200}
            placeholder={t("photo.captionPlaceholder")}
            className={inputBase}
          />
        </FlowField>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setBatchCaptionOpen(false)}
            className={`${btnGhost} flex-1`}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={isBatchWorking}
            onClick={() => void handleBatchCaption()}
            className={`${btnPrimary} flex-1`}
          >
            {isBatchWorking ? t("common.saving") : t("photo.apply")}
          </button>
        </div>
      </Modal>

      <PhotoContextMenu
        photo={contextMenu?.photo ?? null}
        index={contextMenu?.index ?? 0}
        onClose={() => setContextMenu(null)}
        onPreview={() => {
          if (contextMenu) setLightboxIndex(contextMenu.index);
        }}
        onMultiSelect={() => {
          if (!contextMenu) return;
          setMultiSelectMode(true);
          setSelectedIds(new Set([contextMenu.photo.id]));
        }}
        onRate={(score) => {
          if (contextMenu) void handleRate(contextMenu.photo.id, score);
        }}
      />
    </>
  );
}
