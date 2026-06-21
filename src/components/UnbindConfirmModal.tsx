"use client";

import { useCallback, useRef, useState } from "react";
import Modal from "@/components/Modal";
import { btnGhost, btnPrimary } from "@/lib/ui";

interface UnbindConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function UnbindConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
}: UnbindConfirmModalProps) {
  const [breaking, setBreaking] = useState(false);

  const handleConfirm = useCallback(() => {
    setBreaking(true);
    setTimeout(() => {
      onConfirm();
      setBreaking(false);
    }, 500);
  }, [onConfirm]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-sm">
      <div className="text-center">
        <div className={`mx-auto mb-4 text-4xl ${breaking ? "heartbreak-anim" : ""}`}>
          💔
        </div>
        <h3 className="font-serif text-lg text-fg">星轨即将断裂</h3>
        <p className="mt-2 text-sm text-fg-muted">
          解除后伴侣将无法继续编辑此相册，可随时重新绑定
        </p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onClose} className={`${btnGhost} flex-1`}>
            取消
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || breaking}
            className={`${btnPrimary} flex-1 bg-rose-600 hover:bg-rose-500`}
          >
            {isLoading || breaking ? "解除中…" : "确认解除"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
