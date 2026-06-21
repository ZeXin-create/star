"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGalaxyBackgroundLod } from "@/hooks/useGalaxyBackgroundLod";
import {
  buildGalacticDiskParticles,
  createGalacticDiskPointsMaterial,
} from "@/lib/galaxy-disk-points";

const DISK_ROT_SPEED = 0.0005;

interface GalacticDiskProps {
  children?: React.ReactNode;
}

/** Flat rotating galactic disk with variable-star pulsing on 5% of particles. */
export default function GalacticDisk({ children }: GalacticDiskProps) {
  const groupRef = useRef<THREE.Group>(null);
  useGalaxyBackgroundLod(groupRef);

  const diskData = useMemo(() => buildGalacticDiskParticles(), []);
  const { geometry, variableStars, sizes } = diskData;
  const sizeAttr = useMemo(
    () => geometry.getAttribute("aSize") as THREE.BufferAttribute,
    [geometry],
  );

  const material = useMemo(() => createGalacticDiskPointsMaterial(0.85), []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    if (groupRef.current) groupRef.current.rotation.y += DISK_ROT_SPEED;

    const t = clock.getElapsedTime();
    for (const star of variableStars) {
      const pulse = 0.62 + 0.38 * Math.sin((t / star.period) * Math.PI * 2 + star.phase);
      sizes[star.index] = star.baseSize * pulse;
    }
    sizeAttr.needsUpdate = true;
  });

  return (
    <group ref={groupRef} raycast={() => null}>
      <points geometry={geometry} material={material} />
      {children}
    </group>
  );
}
