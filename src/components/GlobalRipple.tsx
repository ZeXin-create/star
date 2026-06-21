"use client";

import { useEffect } from "react";

function createRipple(event: PointerEvent, el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const size = Math.max(rect.width, rect.height) * 2.4;

  const ripple = document.createElement("span");
  ripple.className = "material-ripple";
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  ripple.style.setProperty("--ripple-x", `${x}px`);
  ripple.style.setProperty("--ripple-y", `${y}px`);

  el.appendChild(ripple);
  ripple.addEventListener(
    "animationend",
    () => {
      ripple.remove();
    },
    { once: true },
  );
}

function findRippleTarget(target: Element): HTMLElement | null {
  const button = target.closest("button:not([disabled])");
  if (button instanceof HTMLButtonElement && button.dataset.noRipple === undefined) {
    return button;
  }
  const roleBtn = target.closest('[role="button"]:not([aria-disabled="true"])');
  if (roleBtn instanceof HTMLElement && roleBtn.dataset.noRipple === undefined) {
    return roleBtn;
  }
  return null;
}

export default function GlobalRipple() {
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const el = findRippleTarget(target);
      if (!el) return;

      createRipple(event, el);
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return null;
}
