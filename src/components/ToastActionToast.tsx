"use client";

import toast, { type Toast } from "react-hot-toast";
import { apiFetch } from "@/lib/api";
import { btnGhost } from "@/lib/ui";

interface ToastActionToastProps {
  t: Toast;
  message: string;
  actionLabel: string;
  onAction: () => void | Promise<void>;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function ToastActionToast({
  t,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: ToastActionToastProps) {
  return (
    <div
      className={`stellar-toast-action stellar-toast-action-panel flex max-w-sm items-center gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur-xl ${
        t.visible ? "toast-action-enter" : "toast-action-exit"
      }`}
    >
      <p className="min-w-0 flex-1 leading-snug text-[var(--color-fg-muted)]">
        {message}
      </p>
      <div className="flex shrink-0 gap-1.5">
        {secondaryLabel && onSecondary && (
          <button
            type="button"
            onClick={() => {
              onSecondary();
              toast.dismiss(t.id);
            }}
            className={`${btnGhost} !px-2 !py-1 !text-xs text-fg-muted`}
          >
            {secondaryLabel}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            void Promise.resolve(onAction()).then(() => toast.dismiss(t.id));
          }}
          className={`${btnGhost} !px-2.5 !py-1 !text-xs text-accent`}
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}

export async function restoreAlbumFromTrash(albumId: string): Promise<boolean> {
  const { error } = await apiFetch(`/api/albums/${albumId}/restore`, {
    method: "POST",
  });
  return !error;
}
