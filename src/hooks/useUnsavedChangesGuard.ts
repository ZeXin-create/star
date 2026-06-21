"use client";

import { useEffect } from "react";

const DEFAULT_MESSAGE = "内容未保存，确定离开吗？";

/**
 * Warn before closing tab or navigating away when there are unsaved edits.
 */
export function useUnsavedChangesGuard(isDirty: boolean, message = DEFAULT_MESSAGE) {
  useEffect(() => {
    if (!isDirty) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
    };

    const onClickCapture = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || anchor.target === "_blank") return;
      if (!window.confirm(message)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClickCapture, true);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClickCapture, true);
    };
  }, [isDirty, message]);
}

export function confirmLeaveIfDirty(
  isDirty: boolean,
  message = DEFAULT_MESSAGE,
): boolean {
  if (!isDirty) return true;
  return window.confirm(message);
}
