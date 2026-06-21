"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { ScreenPoint } from "@/lib/galaxy-lasso";
import type { GalaxyWishTrail } from "@/lib/galaxy-wish-api";
import { screenPointToGalaxyWorld } from "@/lib/galaxy-wish-screen";
import type { WishMeteorQueueRef } from "@/components/galaxy/MeteorShower";

interface WishMeteorBridgeProps {
  screenTrail: { start: ScreenPoint; end: ScreenPoint } | null;
  canvasSize: { width: number; height: number };
  wishQueueRef: WishMeteorQueueRef;
  onTrailResolved: (trail: GalaxyWishTrail) => void;
}

/** Converts a screen drag into a 3D wish meteor and enqueues playback. */
export default function WishMeteorBridge({
  screenTrail,
  canvasSize,
  wishQueueRef,
  onTrailResolved,
}: WishMeteorBridgeProps) {
  const { camera } = useThree();

  useEffect(() => {
    if (!screenTrail || canvasSize.width <= 0 || canvasSize.height <= 0) return;

    const start = screenPointToGalaxyWorld(
      screenTrail.start.x,
      screenTrail.start.y,
      camera,
      canvasSize.width,
      canvasSize.height,
      new THREE.Vector3(),
    );
    const end = screenPointToGalaxyWorld(
      screenTrail.end.x,
      screenTrail.end.y,
      camera,
      canvasSize.width,
      canvasSize.height,
      new THREE.Vector3(),
    );

    wishQueueRef.current.push({ start: start.clone(), end: end.clone() });

    onTrailResolved({
      start_x: start.x,
      start_y: start.y,
      start_z: start.z,
      end_x: end.x,
      end_y: end.y,
      end_z: end.z,
    });
  }, [screenTrail, canvasSize, camera, wishQueueRef, onTrailResolved]);

  return null;
}
