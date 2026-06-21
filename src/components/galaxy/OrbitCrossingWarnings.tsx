"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createGlowTexture } from "@/lib/galaxy-textures";

export interface OrbitCrossingView {
  planetA: number;
  planetB: number;
  point: THREE.Vector3;
}

export default function OrbitCrossingWarnings({
  crossings,
}: {
  crossings: OrbitCrossingView[];
}) {
  const glowTex = useMemo(() => createGlowTexture(48), []);
  const refs = useRef<(THREE.Sprite | null)[]>([]);

  useFrame(({ clock }) => {
    const pulse = 0.45 + Math.sin(clock.getElapsedTime() * 5) * 0.35;
    refs.current.forEach((sprite) => {
      if (!sprite) return;
      (sprite.material as THREE.SpriteMaterial).opacity = pulse;
      const base = sprite.userData.baseScale as number;
      sprite.scale.set(base * (0.9 + pulse * 0.2), base * (0.9 + pulse * 0.2), 1);
    });
  });

  if (crossings.length === 0) return null;

  return (
    <group>
      {crossings.map((cross, i) => (
        <sprite
          key={`cross-${cross.planetA}-${cross.planetB}`}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={cross.point}
          scale={[0.55, 0.55, 1]}
          userData={{ baseScale: 0.55 }}
          raycast={() => null}
        >
          <spriteMaterial
            map={glowTex}
            color="#ef4444"
            transparent
            opacity={0.7}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      ))}
    </group>
  );
}
