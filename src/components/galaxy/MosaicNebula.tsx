"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";
import { assetUrl } from "@/lib/api";

interface MosaicNebulaProps {
  planet: StarChainPlanet | null;
}

/** Floating mosaic preview nebula when a planet has an active star-mosaic. */
export default function MosaicNebula({ planet }: MosaicNebulaProps) {
  const groupRef = useRef<THREE.Group>(null);

  const texture = useMemo(() => {
    if (!planet?.mosaicImageUrl) return null;
    const loader = new THREE.TextureLoader();
    const tex = loader.load(assetUrl(planet.mosaicImageUrl));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [planet?.mosaicImageUrl]);

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group || !planet?.mosaicEnabled) return;
    const t = clock.elapsedTime;
    group.rotation.z = Math.sin(t * 0.15) * 0.08;
    group.position.set(
      planet.position.x,
      planet.position.y + 1.2 + Math.sin(t * 0.5) * 0.08,
      planet.position.z,
    );
  });

  if (!planet?.mosaicEnabled || !texture) return null;

  const fill = planet.mosaicFillRatio ?? 0;
  const scale = 1.4 + fill * 1.6;

  return (
    <group ref={groupRef} position={planet.position.toArray()}>
      <mesh position={[0, 1.2, 0]}>
        <planeGeometry args={[scale, scale]} />
        <meshBasicMaterial
          map={texture}
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        position={[0, 1.2, 0]}
        color="#c4b5fd"
        intensity={0.35 * fill}
        distance={6}
      />
    </group>
  );
}
