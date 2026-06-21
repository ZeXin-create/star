"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export const ROUTE_CHANGE_EVENT = "stellar:route-change";

/** Full-screen star-track burst on client-side route changes. */
export default function RouteStarTransition() {
  const pathname = usePathname();
  const prev = useRef(pathname);
  const [active, setActive] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (prev.current === pathname) return;
    prev.current = pathname;

    if (!reducedMotion) {
      setActive(true);
    }
    window.dispatchEvent(new CustomEvent(ROUTE_CHANGE_EVENT));

    const timer = setTimeout(() => setActive(false), 920);
    return () => clearTimeout(timer);
  }, [pathname, reducedMotion]);

  if (!active || reducedMotion) return null;

  return (
    <div
      className="route-star-track pointer-events-none fixed inset-0 z-[90]"
      aria-hidden
    />
  );
}
