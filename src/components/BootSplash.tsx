"use client";

import { useEffect, useState } from "react";

const BOOT_KEY = "stellar-boot-shown";
const BOOT_DURATION_MS = 1000;

export default function BootSplash() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isHome = window.location.pathname === "/";

    try {
      if (sessionStorage.getItem(BOOT_KEY) === "1") return;
      sessionStorage.setItem(BOOT_KEY, "1");
    } catch {
      // show anyway if storage blocked
    }

    if (isHome) return;

    setVisible(true);
    const t = setTimeout(() => setVisible(false), BOOT_DURATION_MS);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  return (
    <div className="boot-splash pointer-events-none fixed inset-0 z-[300] flex flex-col items-center justify-center bg-[var(--color-bg)]">
      <div className="boot-splash-orbit relative flex h-40 w-40 items-center justify-center">
        {Array.from({ length: 8 }).map((_, i) => (
          <span
            key={i}
            className="boot-splash-particle absolute text-warm/80"
            style={{ animationDelay: `${i * 0.12}s` }}
          >
            ✦
          </span>
        ))}
        <div className="boot-splash-core relative z-10 flex flex-col items-center">
          <span className="text-5xl text-warm">✦</span>
          <p className="mt-3 font-serif text-xl tracking-widest text-accent/90">星忆录</p>
          <p className="mt-1 text-[10px] tracking-[0.35em] text-fg-subtle">
            STELLAR MEMORIES
          </p>
        </div>
      </div>
    </div>
  );
}
