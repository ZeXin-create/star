"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function ScrollToStarButton() {
  const [visible, setVisible] = useState(false);
  const [lifting, setLifting] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTop = useCallback(() => {
    setLifting(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => setLifting(false), 900);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={scrollTop}
      className={`scroll-to-star offset-bottom-floating fixed right-4 z-sticky-header flex h-11 w-11 items-center justify-center rounded-full border border-violet-400/30 bg-[var(--color-bg-elevated)] text-accent shadow-lg backdrop-blur-md transition hover:border-violet-300/50 hover:bg-violet-950/90 ${
        lifting ? "scroll-to-star-lift" : ""
      }`}
      aria-label="飞回星轨顶部"
    >
      <span
        className="scroll-to-star-trail pointer-events-none absolute inset-0"
        aria-hidden
      />
      <ArrowUp className="relative h-4 w-4" strokeWidth={2} />
    </button>
  );
}
