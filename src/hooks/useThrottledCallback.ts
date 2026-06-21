"use client";

import { useCallback, useEffect, useRef } from "react";

export function useThrottledCallback<T extends (...args: never[]) => void>(
  fn: T,
  intervalMs: number,
): T {
  const lastRun = useRef(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  const throttled = useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      const elapsed = now - lastRun.current;

      const run = () => {
        lastRun.current = Date.now();
        fnRef.current(...args);
      };

      if (elapsed >= intervalMs) {
        if (pending.current) {
          clearTimeout(pending.current);
          pending.current = null;
        }
        run();
        return;
      }

      if (pending.current) clearTimeout(pending.current);
      pending.current = setTimeout(() => {
        pending.current = null;
        run();
      }, intervalMs - elapsed);
    },
    [intervalMs],
  );

  return throttled as T;
}
