"use client";

import { useEffect } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Sets --scroll-y on <html> for parallax backgrounds. */
export default function ScrollParallaxBridge() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    const onScroll = () => {
      document.documentElement.style.setProperty("--scroll-y", String(window.scrollY));
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reducedMotion]);

  return null;
}
