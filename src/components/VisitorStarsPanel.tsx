"use client";

import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import ListPageSkeleton from "@/components/ListPageSkeleton";
import EmptyState from "@/components/EmptyState";
import PullToRefresh from "@/components/PullToRefresh";
import { apiFetch } from "@/lib/api";
import { useI18n, useT } from "@/components/I18nProvider";
import { formatDateTime } from "@/lib/i18n/format";
import { countUnreadStars, isStarUnread, markStarsRead } from "@/lib/visitor-stars-read";
import { glassCardStatic } from "@/lib/ui";

export interface VisitorStarItem {
  id: string;
  visitor_name: string | null;
  blessing: string | null;
  created_at: string;
}

interface VisitorStarsPanelProps {
  albumId: string;
}

export default function VisitorStarsPanel({ albumId }: VisitorStarsPanelProps) {
  const t = useT();
  const { locale } = useI18n();
  const [stars, setStars] = useState<VisitorStarItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const unreadCount = countUnreadStars(albumId, stars);

  const loadStars = useCallback(async () => {
    const { data } = await apiFetch<{ stars: VisitorStarItem[] }>(
      `/api/albums/${albumId}/visitor-stars`,
    );
    setStars(data?.stars ?? []);
    setIsLoading(false);
  }, [albumId]);

  useEffect(() => {
    void loadStars();
  }, [loadStars]);

  const handleOpen = () => {
    setExpanded(true);
    if (stars.length > 0) {
      markStarsRead(albumId, stars[0].created_at);
    }
  };

  if (isLoading) {
    return (
      <div className="mt-6 w-full max-w-lg">
        <ListPageSkeleton variant="capsule" />
      </div>
    );
  }

  if (stars.length === 0) {
    return (
      <PullToRefresh onRefresh={loadStars} label={t("visitor.pullRefresh")}>
        <EmptyState
          className="mt-6 w-full max-w-lg py-8"
          icon="✦"
          variant="coalesce"
          title={t("visitor.emptyTitle")}
          description={t("visitor.emptyDesc")}
        />
      </PullToRefresh>
    );
  }

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={handleOpen}
        className={`relative mt-6 w-full max-w-lg p-4 text-left ${glassCardStatic}`}
      >
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 fill-amber-300/70 text-warm" strokeWidth={1.5} />
          <span className="text-sm font-medium text-fg">
            {t("visitor.panelTitle")} {stars.length}
          </span>
          {unreadCount > 0 && (
            <span className="ml-auto flex items-center gap-1.5 text-xs text-danger">
              <span className="inline-block h-2 w-2 rounded-full bg-rose-400 visitor-star-unread-dot" />
              {unreadCount} {t("visitor.unread")}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-fg-subtle">{t("visitor.clickHint")}</p>
      </button>
    );
  }

  return (
    <PullToRefresh onRefresh={loadStars} label={t("visitor.pullRefresh")}>
      <div className={`mt-6 w-full max-w-lg p-4 ${glassCardStatic}`}>
        <div className="mb-3 flex items-center gap-2">
          <Star className="h-4 w-4 fill-amber-300/70 text-warm" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-fg">
            {t("visitor.panelTitle")} {stars.length}
          </h3>
        </div>
        <ul className="max-h-48 space-y-3 overflow-y-auto pr-1">
          {stars.map((star) => {
            const unread = isStarUnread(albumId, star.created_at);
            return (
              <li
                key={star.id}
                className="relative rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2"
              >
                {unread && (
                  <span
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-400 visitor-star-unread-dot"
                    aria-label={t("visitor.unread")}
                  />
                )}
                <p className="text-sm text-accent/90">
                  {star.visitor_name ?? t("visitor.anonymous")}
                </p>
                {star.blessing && (
                  <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                    {star.blessing}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-fg-subtle">
                  {formatDateTime(locale, star.created_at)}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </PullToRefresh>
  );
}
