"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { GALAXY_ADAPTIVE_DPR } from "@/lib/galaxy-performance-config";

/** Lowers pixel ratio when FPS drops below target. */
export default function GalaxyAdaptiveDpr() {
  const { gl } = useThree();
  const dprRef = useRef(
    Math.min(
      typeof window !== "undefined" ? window.devicePixelRatio : 1,
      GALAXY_ADAPTIVE_DPR.maxDpr,
    ),
  );
  const frames = useRef(0);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    frames.current += 1;
    elapsed.current += delta;
    if (elapsed.current < GALAXY_ADAPTIVE_DPR.sampleSec) return;

    const fps = frames.current / elapsed.current;
    frames.current = 0;
    elapsed.current = 0;

    let next = dprRef.current;
    if (fps < GALAXY_ADAPTIVE_DPR.targetFps) {
      next = Math.max(GALAXY_ADAPTIVE_DPR.minDpr, next - GALAXY_ADAPTIVE_DPR.stepDown);
    } else if (fps > GALAXY_ADAPTIVE_DPR.recoverFps) {
      const cap = Math.min(
        typeof window !== "undefined" ? window.devicePixelRatio : 1,
        GALAXY_ADAPTIVE_DPR.maxDpr,
      );
      next = Math.min(cap, next + GALAXY_ADAPTIVE_DPR.stepUp);
    }

    if (Math.abs(next - dprRef.current) > 0.01) {
      dprRef.current = next;
      gl.setPixelRatio(next);
    }
  });

  return null;
}
