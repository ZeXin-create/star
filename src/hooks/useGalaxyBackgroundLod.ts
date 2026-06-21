"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import * as THREE from "three";
import { GALAXY_LOD_BACKGROUND } from "@/lib/galaxy-performance-config";

const ORIGIN = new THREE.Vector3();

/** Toggle object visibility when camera distance exceeds LOD threshold. */
export function useGalaxyBackgroundLod(
  groupRef: RefObject<THREE.Object3D | null>,
  center: THREE.Vector3 = ORIGIN,
  maxDistance: number = GALAXY_LOD_BACKGROUND,
): void {
  const { camera } = useThree();

  useFrame(() => {
    const obj = groupRef.current;
    if (!obj) return;
    obj.visible = camera.position.distanceTo(center) <= maxDistance;
  });
}
