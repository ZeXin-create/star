"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Options {
  delayMs?: number;
  enabled?: boolean;
}

/** Hide chrome while scrolling; show again after scroll stops. */
export function useScrollHideChrome({ delayMs = 300, enabled = true }: Options = {}) {
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onScrollActivity = useCallback(() => {
    if (!enabled) return;
    setVisible(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setVisible(true), delayMs);
  }, [delayMs, enabled]);

  useEffect(() => {
    if (!enabled) {
      setVisible(true);
      return;
    }

    window.addEventListener("scroll", onScrollActivity, { passive: true });
    window.addEventListener("touchmove", onScrollActivity, { passive: true });
    window.addEventListener("wheel", onScrollActivity, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScrollActivity);
      window.removeEventListener("touchmove", onScrollActivity);
      window.removeEventListener("wheel", onScrollActivity);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [enabled, onScrollActivity]);

  return { visible, onScrollActivity };
}
