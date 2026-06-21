"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { apiFetch, type AlbumSummary } from "@/lib/api";
import { stellarToast } from "@/lib/toast";
import { btnGhost, btnPrimary, inputBase } from "@/lib/ui";

interface DeleteAlbumModalProps {
  album: AlbumSummary | null;
  onClose: () => void;
  onDeleted?: () => void;
}

export default function DeleteAlbumModal({
  album,
  onClose,
  onDeleted,
}: DeleteAlbumModalProps) {
  const t = useT();
  const [isDeleting, setIsDeleting] = useState(false);

  if (!album) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    const { error } = await apiFetch(`/api/albums/${album.id}`, {
      method: "DELETE",
    });
    setIsDeleting(false);
    if (error) {
      stellarToast.error(error);
      return;
    }
    stellarToast.trashMoved(album.id, album.name, onDeleted);
    onClose();
    onDeleted?.();
  };

  return (
    <Modal isOpen onClose={onClose} maxWidth="max-w-sm">
      <h2 className="type-title text-fg">{t("modal.deleteAlbumTitle")}</h2>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">
        {formatMessage(t("modal.deleteAlbumDesc"), { name: album.name })}
      </p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={onClose} className={`${btnGhost} flex-1`}>
          {t("common.cancel")}
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => void handleDelete()}
          className={`${btnPrimary} flex-1 !bg-rose-600/90 hover:!bg-rose-500`}
        >
          {isDeleting ? t("modal.processing") : t("albumSettings.moveToTrash")}
        </button>
      </div>
    </Modal>
  );
}

interface PermanentDeleteAlbumModalProps {
  album: { id: string; name: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}

export function PermanentDeleteAlbumModal({
  album,
  onClose,
  onDeleted,
}: PermanentDeleteAlbumModalProps) {
  const t = useT();
  const [confirmName, setConfirmName] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  if (!album) return null;

  const handleDelete = async () => {
    if (confirmName.trim() !== album.name) {
      stellarToast.error(t("modal.nameMismatch"));
      return;
    }
    setIsDeleting(true);
    const { error } = await apiFetch(`/api/albums/${album.id}/permanent`, {
      method: "DELETE",
      body: JSON.stringify({ confirm_name: confirmName.trim() }),
    });
    setIsDeleting(false);
    if (error) {
      stellarToast.error(error);
      return;
    }
    stellarToast.info(t("modal.permanentlyDeleted"));
    onClose();
    onDeleted?.();
  };

  return (
    <Modal isOpen onClose={onClose} maxWidth="max-w-sm">
      <h2 className="type-title text-danger">{t("modal.permanentDeleteTitle")}</h2>
      <p className="mt-2 text-sm text-fg-muted">
        {formatMessage(t("modal.permanentDeleteDesc"), { name: album.name })}
      </p>
      <input
        type="text"
        value={confirmName}
        onChange={(e) => setConfirmName(e.target.value)}
        placeholder={t("modal.nameConfirmPlaceholder")}
        className={`${inputBase} mt-4`}
      />
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={onClose} className={`${btnGhost} flex-1`}>
          {t("common.cancel")}
        </button>
        <button
          type="button"
          disabled={isDeleting || confirmName.trim() !== album.name}
          onClick={() => void handleDelete()}
          className={`${btnPrimary} flex-1 !bg-rose-700/90 hover:!bg-rose-600 disabled:opacity-40`}
        >
          {isDeleting ? t("modal.permanentDeleting") : t("modal.permanentDelete")}
        </button>
      </div>
    </Modal>
  );
}
