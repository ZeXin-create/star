"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  cameraToEquatorial,
  type GalaxyEquatorialCoords,
} from "@/lib/galaxy-coordinates";

interface CameraCoordinateBridgeProps {
  onUpdate: (coords: GalaxyEquatorialCoords) => void;
}

/** Reports pseudo RA/Dec from camera position (~8 Hz to limit React churn). */
export default function CameraCoordinateBridge({
  onUpdate,
}: CameraCoordinateBridgeProps) {
  const { camera } = useThree();
  const lastEmit = useRef(0);
  const lastRa = useRef("");
  const lastDec = useRef("");

  useFrame(() => {
    const now = performance.now();
    if (now - lastEmit.current < 120) return;
    lastEmit.current = now;

    const coords = cameraToEquatorial(camera.position);
    if (coords.ra === lastRa.current && coords.dec === lastDec.current) return;
    lastRa.current = coords.ra;
    lastDec.current = coords.dec;
    onUpdate(coords);
  });

  return null;
}
