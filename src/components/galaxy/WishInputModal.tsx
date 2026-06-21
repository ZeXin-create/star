"use client";

import { useCallback, useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { useAuthStore } from "@/store/useAuthStore";
import {
  createGalaxyWish,
  type GalaxyWishTrail,
  wishToDiaryEntry,
} from "@/lib/galaxy-wish-api";
import type { GalaxyDiaryEntry } from "@/lib/galaxy-diary-storage";

interface WishInputModalProps {
  open: boolean;
  trail: GalaxyWishTrail | null;
  onClose: () => void;
  onWishCreated: (entry: GalaxyDiaryEntry) => void;
}

export default function WishInputModal({
  open,
  trail,
  onClose,
  onWishCreated,
}: WishInputModalProps) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const [text, setText] = useState("");
  const [nickname, setNickname] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setText("");
    setNickname(user?.nickname ?? "");
    setError(null);
    setSubmitting(false);
  }, [open, user?.nickname]);

  const handleClose = useCallback(() => {
    if (submitting) return;
    onClose();
  }, [submitting, onClose]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = text.trim();
      if (!trimmed || submitting) return;

      setSubmitting(true);
      setError(null);
      try {
        const wish = await createGalaxyWish(trimmed, {
          nickname: user ? undefined : nickname,
          trail: trail ?? undefined,
        });
        onWishCreated(wishToDiaryEntry(wish));
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : t("galaxy.wishFailed"));
      } finally {
        setSubmitting(false);
      }
    },
    [text, submitting, user, nickname, trail, onWishCreated, onClose, t],
  );

  if (!open) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-app-overlay p-4 backdrop-blur-sm">
      <div
        className="panel-surface w-full max-w-sm rounded-2xl border border-amber-400/30 p-5 shadow-2xl"
        role="dialog"
        aria-labelledby="wish-modal-title"
      >
        <div className="mb-4 flex items-center gap-2">
          <span className="text-lg" aria-hidden>
            ☄️
          </span>
          <h2 id="wish-modal-title" className="text-base font-medium text-amber-100">
            {t("galaxy.wishTitle")}
          </h2>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-fg-muted">
          {t("galaxy.wishSubtitle")}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          {!user && (
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t("galaxy.nicknameOptional")}
              maxLength={50}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-fg outline-none focus:border-amber-400/50"
            />
          )}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("galaxy.wishPlaceholder")}
            maxLength={100}
            rows={3}
            autoFocus
            className="w-full resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-fg outline-none focus:border-amber-400/50"
          />
          {error && <p className="text-xs text-danger/90">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 rounded-lg border border-[var(--color-border)] py-2 text-sm text-fg-muted transition hover:text-fg disabled:opacity-40"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={!text.trim() || submitting}
              className="flex-1 rounded-lg bg-gradient-to-r from-amber-500/90 to-violet-600/90 py-2 text-sm font-medium text-fg transition hover:from-amber-400 hover:to-violet-500 disabled:opacity-40"
            >
              {submitting ? t("galaxy.wishSending") : t("galaxy.wishSubmit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
