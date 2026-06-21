"use client";

import Modal from "@/components/Modal";
import { useT } from "@/components/I18nProvider";
import { btnGhost, btnPrimary } from "@/lib/ui";

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function LogoutConfirmModal({
  isOpen,
  onClose,
  onConfirm,
}: LogoutConfirmModalProps) {
  const t = useT();

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-sm">
      <div className="text-center">
        <div className="book-close-anim mx-auto mb-4 h-16 w-24">
          <div className="book-close-left" />
          <div className="book-close-right" />
        </div>
        <h3 className="font-serif text-lg text-fg">{t("modal.logoutTitle")}</h3>
        <p className="mt-2 text-sm text-fg-muted">{t("modal.logoutDesc")}</p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onClose} className={`${btnGhost} flex-1`}>
            {t("modal.stay")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${btnPrimary} flex-1 !rounded-full`}
          >
            {t("modal.confirmLogout")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
