"use client";

import { useCallback, useRef } from "react";

/** Preserve scroll position when prepending/expanding content above the fold. */
export function useScrollAnchor() {
  const anchorRef = useRef<{ top: number; height: number } | null>(null);

  const capture = useCallback(() => {
    anchorRef.current = {
      top: window.scrollY,
      height: document.documentElement.scrollHeight,
    };
  }, []);

  const restore = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const delta = document.documentElement.scrollHeight - anchor.height;
    window.scrollTo({ top: anchor.top + delta, behavior: "instant" as ScrollBehavior });
    anchorRef.current = null;
  }, []);

  return { capture, restore };
}
