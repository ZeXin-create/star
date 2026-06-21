"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createSpiralGalaxyTexture } from "@/lib/galaxy-textures";
import { GALAXY_TEXTURE } from "@/lib/galaxy-performance-config";

export default function GalaxySpiralArms() {
  const groupRef = useRef<THREE.Group>(null);
  const tex = useMemo(() => createSpiralGalaxyTexture(GALAXY_TEXTURE.spiral), []);

  useEffect(() => () => tex.dispose(), [tex]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.z = clock.getElapsedTime() * 0.012;
  });

  return (
    <group ref={groupRef} position={[0, 0, -200]}>
      <mesh raycast={() => null}>
        <planeGeometry args={[280, 280]} />
        <meshBasicMaterial
          map={tex}
          transparent
          opacity={0.32}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 6]} raycast={() => null}>
        <planeGeometry args={[240, 240]} />
        <meshBasicMaterial
          map={tex}
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
