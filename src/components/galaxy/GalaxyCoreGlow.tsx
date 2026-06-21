"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GALAXY_CORE_GLOW } from "@/lib/galaxy-atmosphere-config";
import { GALAXY_TEXTURE } from "@/lib/galaxy-performance-config";
import { createCoreGlowTexture } from "@/lib/galaxy-textures";

export default function GalaxyCoreGlow() {
  const spriteRef = useRef<THREE.Sprite>(null);
  const tex = useMemo(() => createCoreGlowTexture(GALAXY_TEXTURE.coreGlow), []);

  useEffect(() => () => tex.dispose(), [tex]);

  useFrame(({ clock }) => {
    if (!spriteRef.current) return;
    const pulse = 1 + Math.sin(clock.getElapsedTime() * 0.35) * 0.06;
    const s = GALAXY_CORE_GLOW.radius * 2 * pulse;
    spriteRef.current.scale.set(s, s, 1);
    (spriteRef.current.material as THREE.SpriteMaterial).opacity =
      GALAXY_CORE_GLOW.opacity * (0.92 + Math.sin(clock.getElapsedTime() * 0.5) * 0.08);
  });

  return (
    <sprite ref={spriteRef} position={GALAXY_CORE_GLOW.position} raycast={() => null}>
      <spriteMaterial
        map={tex}
        color={GALAXY_CORE_GLOW.color}
        transparent
        opacity={GALAXY_CORE_GLOW.opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}
