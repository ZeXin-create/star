"use client";

import Modal from "@/components/Modal";
import PhotoRatingStars from "@/components/PhotoRatingStars";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { btnGhost, btnPrimary } from "@/lib/ui";
import type { PhotoItem } from "@/lib/api";

interface PhotoContextMenuProps {
  photo: PhotoItem | null;
  index: number;
  onClose: () => void;
  onPreview: () => void;
  onMultiSelect: () => void;
  onRate: (score: number) => void;
}

export default function PhotoContextMenu({
  photo,
  index,
  onClose,
  onPreview,
  onMultiSelect,
  onRate,
}: PhotoContextMenuProps) {
  const t = useT();
  if (!photo) return null;

  return (
    <Modal isOpen onClose={onClose} maxWidth="max-w-xs">
      <p className="mb-1 text-sm text-fg-muted">
        {formatMessage(t("photo.photoNumber"), { n: index + 1 })}
      </p>
      <p className="mb-4 truncate text-sm font-medium text-fg">
        {photo.caption ?? t("photo.untitled")}
      </p>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          className={`${btnPrimary} w-full`}
          onClick={() => {
            onClose();
            onPreview();
          }}
        >
          {t("photo.fullscreenPreview")}
        </button>
        <button
          type="button"
          className={`${btnGhost} w-full`}
          onClick={() => {
            onClose();
            onMultiSelect();
          }}
        >
          {t("photo.enterMultiSelect")}
        </button>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
          <p className="mb-2 text-xs text-fg-muted">{t("photo.rateStardust")}</p>
          <PhotoRatingStars
            score={photo.stardust_score}
            myRating={photo.my_rating}
            count={photo.rating_count}
            interactive
            size="md"
            onRate={(score) => {
              onRate(score);
              onClose();
            }}
          />
        </div>
      </div>
    </Modal>
  );
}
