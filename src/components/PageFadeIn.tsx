"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isMorphActive } from "@/lib/shared-album-transition";

export default function PageFadeIn({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [starTrack, setStarTrack] = useState(false);
  const prevPath = useRef(pathname);
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      requestAnimationFrame(() => setVisible(true));
      return;
    }

    if (prevPath.current === pathname) {
      setVisible(true);
      return;
    }

    const from = prevPath.current;
    prevPath.current = pathname;

    if (from.startsWith("/auth") || pathname.startsWith("/auth")) {
      setVisible(true);
      return;
    }

    if (isMorphActive()) {
      setVisible(false);
      const onMorphEnd = () => {
        setVisible(true);
        setStarTrack(false);
      };
      window.addEventListener("stellar:album-morph-end", onMorphEnd, { once: true });
      return () => window.removeEventListener("stellar:album-morph-end", onMorphEnd);
    }

    setVisible(false);
    if (!reducedMotion) {
      setStarTrack(true);
    }

    let innerId = 0;
    const outerId = requestAnimationFrame(() => {
      innerId = requestAnimationFrame(() => setVisible(true));
    });

    const trackTimer = reducedMotion ? null : setTimeout(() => setStarTrack(false), 900);

    return () => {
      cancelAnimationFrame(outerId);
      cancelAnimationFrame(innerId);
      if (trackTimer) clearTimeout(trackTimer);
    };
  }, [pathname, reducedMotion]);

  return (
    <div
      id="main-content"
      className={`page-fade-in min-h-full ${visible ? "page-fade-in-visible" : ""} ${
        starTrack && !reducedMotion ? "page-star-track-enter" : ""
      }`}
    >
      {children}
    </div>
  );
}
