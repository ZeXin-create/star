"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAX_TILT = 3;
const LERP = 0.1;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

type DeviceOrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<PermissionState>;
};

export function useGyroscopeParallax(active: boolean) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isActive, setIsActive] = useState(false);
  const baseline = useRef<{ beta: number; gamma: number } | null>(null);
  const current = useRef({ rotateX: 0, rotateY: 0 });
  const target = useRef({ rotateX: 0, rotateY: 0 });

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined") return false;

    const Orientation = DeviceOrientationEvent as DeviceOrientationEventWithPermission;
    if (typeof Orientation.requestPermission === "function") {
      try {
        const state = await Orientation.requestPermission();
        if (state !== "granted") return false;
      } catch {
        return false;
      }
    }

    setIsActive(true);
    return true;
  }, []);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;

    const Orientation = DeviceOrientationEvent as DeviceOrientationEventWithPermission;
    if (typeof Orientation.requestPermission !== "function") {
      setIsActive(true);
    }
  }, [active]);

  useEffect(() => {
    if (!active) {
      setIsActive(false);
      baseline.current = null;
      target.current = { rotateX: 0, rotateY: 0 };
      current.current = { rotateX: 0, rotateY: 0 };
      setTilt({ rotateX: 0, rotateY: 0 });
    }
  }, [active]);

  useEffect(() => {
    if (!active || !isActive || typeof window === "undefined") return;

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta == null || event.gamma == null) return;

      if (!baseline.current) {
        baseline.current = { beta: event.beta, gamma: event.gamma };
      }

      const deltaBeta = event.beta - baseline.current.beta;
      const deltaGamma = event.gamma - baseline.current.gamma;

      target.current = {
        rotateX: clamp(-deltaBeta * 0.07, -MAX_TILT, MAX_TILT),
        rotateY: clamp(deltaGamma * 0.1, -MAX_TILT, MAX_TILT),
      };
    };

    window.addEventListener("deviceorientation", onOrientation, true);
    return () => window.removeEventListener("deviceorientation", onOrientation, true);
  }, [active, isActive]);

  useEffect(() => {
    if (!active || !isActive) return;

    let frameId = 0;
    const tick = () => {
      current.current.rotateX +=
        (target.current.rotateX - current.current.rotateX) * LERP;
      current.current.rotateY +=
        (target.current.rotateY - current.current.rotateY) * LERP;

      setTilt({
        rotateX: current.current.rotateX,
        rotateY: current.current.rotateY,
      });
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, [active, isActive]);

  return { tilt, requestPermission, isActive };
}
