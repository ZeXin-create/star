"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { apiUrl } from "@/lib/api";
import { getVisitorKey } from "@/lib/visitor";
import { playUiClick } from "@/lib/ui-sound";
import { stellarToast } from "@/lib/toast";
import { btnSecondary, glassCardStatic, inputBase } from "@/lib/ui";
import FlowField from "@/components/FlowField";

interface VisitorStarButtonProps {
  shareId: string;
  ownerName?: string | null;
}

export default function VisitorStarButton({
  shareId,
  ownerName,
}: VisitorStarButtonProps) {
  const t = useT();
  const [total, setTotal] = useState(0);
  const [hasMarked, setHasMarked] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [blessing, setBlessing] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meteorVisible, setMeteorVisible] = useState(false);
  const [formFocused, setFormFocused] = useState(false);

  const visitorKey = getVisitorKey();

  const loadStatus = async () => {
    const params = new URLSearchParams({ visitor_key: visitorKey });
    const res = await fetch(
      `${apiUrl(`/api/share/${shareId}/stars`)}?${params.toString()}`,
    );
    if (!res.ok) return;
    const data = await res.json();
    setTotal(data.total ?? 0);
    setHasMarked(!!data.has_marked);
  };

  useEffect(() => {
    void loadStatus();
  }, [shareId, visitorKey]);

  useEffect(() => {
    document.body.classList.toggle("visitor-focus-bright", formFocused);
    return () => document.body.classList.remove("visitor-focus-bright");
  }, [formFocused]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasMarked) return;

    setIsSubmitting(true);
    setError(null);

    const res = await fetch(apiUrl(`/api/share/${shareId}/stars`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitor_key: visitorKey,
        visitor_name: visitorName.trim() || null,
        blessing: blessing.trim() || null,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(data.detail ?? t("visitor.markFailed"));
      setIsSubmitting(false);
      return;
    }

    setHasMarked(true);
    setShowForm(false);
    setTotal((n) => n + 1);
    setIsSubmitting(false);
    setMeteorVisible(true);
    setTimeout(() => setMeteorVisible(false), 800);
    playUiClick("ding");
    stellarToast.starMarked();
  };

  return (
    <div className="mt-8 flex w-full max-w-md flex-col items-center">
      {ownerName && (
        <div className="group mb-4 flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 backdrop-blur-sm">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500/30 text-sm">
            {ownerName.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="text-sm text-fg">
              {ownerName}
              <span className="text-fg-subtle"> {t("visitor.ownerAlbum")}</span>
            </p>
            <p className="text-[10px] text-fg-subtle opacity-0 transition group-hover:opacity-100">
              {t("visitor.clickToMark")}
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          if (!hasMarked) {
            playUiClick("ding");
            setShowForm((v) => !v);
          }
        }}
        disabled={hasMarked}
        className={`${btnSecondary} group relative !rounded-full px-6 py-3 transition-all ${
          hasMarked
            ? "!border-amber-400/40 !text-warm"
            : "hover:shadow-[0_0_24px_rgba(251,191,36,0.35)]"
        }`}
        aria-label={hasMarked ? t("visitor.markedLabel") : t("visitor.markButton")}
      >
        {hasMarked && <span className="star-halo pointer-events-none" aria-hidden />}
        <Star
          className={`mr-2 inline h-5 w-5 transition-transform ${
            hasMarked ? "fill-amber-300 text-warm" : "text-warm/80 group-hover:scale-110"
          }`}
          strokeWidth={1.5}
        />
        {hasMarked ? t("visitor.thanks") : t("visitor.markButton")}
      </button>

      {meteorVisible && (
        <span className="comment-meteor pointer-events-none fixed left-1/2 top-1/2 text-2xl text-warm">
          ☄
        </span>
      )}

      <p className="mt-2 text-xs text-fg-subtle">
        {total} {t("visitor.visitorCount")}
      </p>

      {showForm && !hasMarked && (
        <form
          onSubmit={handleSubmit}
          className={`mt-4 w-full space-y-3 p-4 ${glassCardStatic}`}
        >
          <FlowField>
            <input
              type="text"
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              onFocus={() => setFormFocused(true)}
              onBlur={() => setFormFocused(false)}
              placeholder={t("visitor.namePlaceholder")}
              maxLength={50}
              className={`${inputBase} !py-2 !text-sm`}
            />
          </FlowField>
          <FlowField>
            <textarea
              value={blessing}
              onChange={(e) => setBlessing(e.target.value)}
              onFocus={() => setFormFocused(true)}
              onBlur={() => setFormFocused(false)}
              placeholder={t("visitor.messagePlaceholder")}
              maxLength={200}
              rows={2}
              className={`${inputBase} !py-2 !text-sm resize-none`}
            />
          </FlowField>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`${btnSecondary} flex-1 !rounded-full`}
            >
              {isSubmitting ? t("visitor.confirming") : t("visitor.confirm")}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className={`${btnSecondary} !rounded-full`}
            >
              {t("common.cancel")}
            </button>
          </div>
          {error && <p className="text-xs text-danger">{error}</p>}
        </form>
      )}
    </div>
  );
}
