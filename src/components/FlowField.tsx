"use client";

import type { ReactNode } from "react";

interface FlowFieldProps {
  children: ReactNode;
  className?: string;
}

const FOCUS_EVENT = "stellar-input-focus";

function dispatchFocus(active: boolean, target?: EventTarget | null) {
  if (typeof window === "undefined") return;
  if (!active || !(target instanceof HTMLElement)) {
    window.dispatchEvent(
      new CustomEvent(FOCUS_EVENT, { detail: { active: false, x: 0, y: 0 } }),
    );
    return;
  }

  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const rect = target.getBoundingClientRect();
  window.dispatchEvent(
    new CustomEvent(FOCUS_EVENT, {
      detail: {
        active: true,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      },
    }),
  );
}

/** Wraps text inputs / textareas for bottom flowing light bar on focus */
export default function FlowField({ children, className = "" }: FlowFieldProps) {
  return (
    <div
      className={`input-flow-field ${className}`.trim()}
      onFocusCapture={(e) => dispatchFocus(true, e.target)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          dispatchFocus(false);
        }
      }}
    >
      {children}
    </div>
  );
}
