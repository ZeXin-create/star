"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createMilkyWayPanoramaTexture } from "@/lib/galaxy-textures";
import { useGalaxyBackgroundLod } from "@/hooks/useGalaxyBackgroundLod";

const SPHERE_R = 500;
const PANORAMA_URL = "/textures/milkyway_panorama.jpg";

/** Inner-sphere Milky Way background; procedural fallback if local texture load fails. */
export default function MilkyWayBackground() {
  const groupRef = useRef<THREE.Group>(null);
  useGalaxyBackgroundLod(groupRef);

  const procedural = useMemo(() => createMilkyWayPanoramaTexture(2048, 1024), []);
  const [map, setMap] = useState<THREE.Texture>(procedural);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();

    loader.load(
      PANORAMA_URL,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        setMap((prev) => {
          if (prev !== procedural) prev.dispose();
          return tex;
        });
      },
      undefined,
      () => {
        if (!cancelled) setMap(procedural);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [procedural]);

  useEffect(() => {
    return () => {
      map.dispose();
    };
  }, [map]);

  return (
    <group ref={groupRef} raycast={() => null}>
      <mesh renderOrder={-10}>
        <sphereGeometry args={[SPHERE_R, 48, 32]} />
        <meshBasicMaterial
          map={map}
          side={THREE.BackSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
