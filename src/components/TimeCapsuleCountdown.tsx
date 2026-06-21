"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function formatCountdown(ms: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return { days, hours, minutes, seconds };
}

interface TimeCapsuleCountdownProps {
  unlockAt: string;
  className?: string;
}

export default function TimeCapsuleCountdown({
  unlockAt,
  className = "",
}: TimeCapsuleCountdownProps) {
  const { locale } = useI18n();
  const [remaining, setRemaining] = useState(
    () => new Date(unlockAt).getTime() - Date.now(),
  );

  useEffect(() => {
    const tick = () => setRemaining(new Date(unlockAt).getTime() - Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [unlockAt]);

  if (remaining <= 0) return null;

  const { days, hours, minutes, seconds } = formatCountdown(remaining);
  const sep = locale === "zh" ? "天" : "d";

  return (
    <span
      className={`type-mono inline-flex items-center gap-1 text-xs tabular-nums text-warm/80 ${className}`}
      aria-live="polite"
    >
      <span className="text-base">⏳</span>
      {days > 0 && (
        <>
          <span>{days}</span>
          <span className="text-fg-subtle">{sep}</span>
        </>
      )}
      <span>{pad(hours)}</span>
      <span className="text-fg-subtle">:</span>
      <span>{pad(minutes)}</span>
      <span className="text-fg-subtle">:</span>
      <span>{pad(seconds)}</span>
    </span>
  );
}
