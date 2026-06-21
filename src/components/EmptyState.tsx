"use client";

import { useMemo } from "react";
import { btnPrimary } from "@/lib/ui";
import { pickRandom } from "@/lib/empty-state-copy";

interface EmptyStateProps {
  icon?: string;
  title?: string;
  /** When set, a random line is chosen once per mount. */
  titlePool?: string[];
  description?: string;
  descriptionPool?: string[];
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  variant?: "coalesce" | "drift" | "none";
}

export default function EmptyState({
  icon = "✦",
  title,
  titlePool,
  description,
  descriptionPool,
  actionLabel,
  onAction,
  className = "",
  variant = "drift",
}: EmptyStateProps) {
  const resolvedTitle = useMemo(
    () => title ?? (titlePool ? pickRandom(titlePool) : "暂无内容"),
    [title, titlePool],
  );
  const resolvedDescription = useMemo(
    () => description ?? (descriptionPool ? pickRandom(descriptionPool) : undefined),
    [description, descriptionPool],
  );

  return (
    <div
      className={`empty-state-wrap relative flex flex-col items-center px-4 py-12 text-center ${className}`}
    >
      {variant === "drift" && (
        <div className="empty-state-particles pointer-events-none absolute inset-0 overflow-hidden" />
      )}

      {variant === "coalesce" ? (
        <div className="stardust-coalesce relative mb-8 h-28 w-28">
          <div className="coalesce-book absolute inset-0 flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md">
            <span className="font-serif text-2xl text-accent/80">{icon}</span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="coalesce-particle absolute text-warm/70"
              style={{
                left: `${20 + (i % 4) * 20}%`,
                top: `${10 + Math.floor(i / 4) * 30}%`,
                animationDelay: `${i * 0.08}s`,
              }}
            >
              ✦
            </span>
          ))}
        </div>
      ) : (
        <div className="relative mb-6 text-5xl opacity-80">{icon}</div>
      )}

      <p className="relative font-serif text-xl text-fg-muted">{resolvedTitle}</p>
      {resolvedDescription && (
        <p className="relative mt-2 max-w-xs text-sm text-fg-subtle">
          {resolvedDescription}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`${btnPrimary} relative mt-8 !rounded-full shadow-[0_0_24px_rgba(139,92,246,0.4)]`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
