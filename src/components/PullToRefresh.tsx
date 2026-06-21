"use client";

import { useCallback, useRef, useState } from "react";
import { useT } from "@/components/I18nProvider";

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
  disabled?: boolean;
  label?: string;
}

export default function PullToRefresh({
  onRefresh,
  children,
  disabled,
  label,
}: PullToRefreshProps) {
  const tr = useT();
  const resolvedLabel = label ?? tr("common.pullRefresh");
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const pulling = useRef(false);

  const THRESHOLD = 72;

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || refreshing) return;
      if (window.scrollY > 0) return;
      startY.current = e.touches[0].clientY;
      pulling.current = true;
    },
    [disabled, refreshing],
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!pulling.current || disabled || refreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0) setPull(Math.min(dy * 0.5, 100));
      else setPull(0);
    },
    [disabled, refreshing],
  );

  const onTouchEnd = useCallback(async () => {
    if (!pulling.current) return;
    pulling.current = false;
    if (pull >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPull(THRESHOLD);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  }, [pull, onRefresh, refreshing]);

  const showLabel = pull > 20 || refreshing;

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={() => void onTouchEnd()}
    >
      <div
        className="flex flex-col items-center justify-center overflow-hidden transition-[height] duration-200"
        style={{ height: pull > 0 ? pull : 0 }}
      >
        {showLabel && (
          <>
            <span
              className={`text-xl text-accent/80 ${refreshing ? "pull-refresh-indicator" : ""}`}
            >
              ✦
            </span>
            <span className="mt-1 text-[10px] text-fg-subtle">
              {refreshing
                ? tr("common.pullRefreshing")
                : pull >= THRESHOLD
                  ? tr("common.pullRelease")
                  : resolvedLabel}
            </span>
          </>
        )}
      </div>
      {children}
    </div>
  );
}
