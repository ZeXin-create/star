"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { useT } from "@/components/I18nProvider";

const TOUR_KEY = "stellar-onboarding-done";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export default function OnboardingTour() {
  const t = useT();
  const steps = useMemo(
    () => [
      {
        target: "#create-album-form",
        title: t("onboarding.createTitle"),
        body: t("onboarding.createBody"),
      },
      {
        target: "#join-partner-form",
        title: t("onboarding.partnerTitle"),
        body: t("onboarding.partnerBody"),
      },
      {
        target: "#dashboard-album-grid",
        title: t("onboarding.uploadTitle"),
        body: t("onboarding.uploadBody"),
      },
      {
        target: "#dashboard-theme-hint",
        title: t("onboarding.themeTitle"),
        body: t("onboarding.themeBody"),
      },
    ],
    [t],
  );

  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(TOUR_KEY) === "1") return;
    } catch {
      return;
    }
    const timer = setTimeout(() => setActive(true), 600);
    return () => clearTimeout(timer);
  }, []);

  const measure = useCallback(
    (index: number) => {
      const sel = steps[index]?.target;
      if (!sel) return;
      const el = document.querySelector(sel);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({
        top: r.top - 8,
        left: r.left - 8,
        width: r.width + 16,
        height: r.height + 16,
      });
    },
    [steps],
  );

  const advance = useCallback(
    (from: number): number => {
      for (let i = from + 1; i < steps.length; i++) {
        const el = document.querySelector(steps[i].target);
        if (el) return i;
      }
      return -1;
    },
    [steps],
  );

  const finish = useCallback(() => {
    try {
      localStorage.setItem(TOUR_KEY, "1");
    } catch {
      // ignore
    }
    setActive(false);
  }, []);

  useEffect(() => {
    if (!active) return;
    const el = document.querySelector(steps[step]?.target ?? "");
    if (!el) {
      const nextIdx = advance(step);
      if (nextIdx >= 0) {
        setStep(nextIdx);
      } else if (step > 0) {
        finish();
      }
      return;
    }
    measure(step);
    const onResize = () => measure(step);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [active, step, measure, advance, finish, steps]);

  const next = () => {
    if (step >= steps.length - 1) {
      finish();
      return;
    }
    const nextIdx = advance(step);
    if (nextIdx >= 0) {
      setStep(nextIdx);
    } else {
      finish();
    }
  };

  if (!active) return null;

  const current = steps[step];

  return (
    <div className="fixed inset-0 z-[180]" aria-modal role="dialog">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" />

      {rect && (
        <div
          className="pointer-events-none absolute rounded-2xl ring-2 ring-amber-300/80 ring-offset-2 ring-offset-transparent transition-all duration-300"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.65)",
          }}
        />
      )}

      <div
        className="panel-surface absolute left-1/2 w-[min(92vw,360px)] -translate-x-1/2 rounded-2xl border p-5 shadow-2xl backdrop-blur-xl"
        style={{
          top: rect
            ? Math.min(rect.top + rect.height + 16, window.innerHeight - 200)
            : "30%",
        }}
      >
        <p className="text-xs text-accent/70">
          {t("onboarding.stepCounter")} {step + 1} / {steps.length}
        </p>
        <h3 className="mt-1 font-serif text-lg text-fg">{current.title}</h3>
        <p className="mt-2 text-sm text-fg-muted">{current.body}</p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={finish}
            className={`${btnGhost} flex-1 !text-sm`}
          >
            {t("onboarding.skip")}
          </button>
          <button
            type="button"
            onClick={next}
            className={`${btnPrimary} flex-1 !text-sm`}
          >
            {step >= steps.length - 1 ? t("onboarding.done") : t("onboarding.next")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function isOnboardingDone(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(TOUR_KEY) === "1";
  } catch {
    return true;
  }
}
