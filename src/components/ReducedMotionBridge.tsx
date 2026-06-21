"use client";

import { useEffect } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Mirrors reduced-motion preference to `html[data-reduced-motion]` for CSS hooks. */
export default function ReducedMotionBridge() {
  const reduced = useReducedMotion();

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reduced ? "true" : "false";
  }, [reduced]);

  return null;
}
