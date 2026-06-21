"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createDustSmokeTexture } from "@/lib/galaxy-textures";

const DUST_CURVES = [
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-92, 0.4, -28),
    new THREE.Vector3(-52, -0.6, 18),
    new THREE.Vector3(-8, 0.2, 42),
    new THREE.Vector3(38, -0.3, 22),
    new THREE.Vector3(88, 0.5, -18),
  ]),
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-78, -0.5, 32),
    new THREE.Vector3(-28, 0.3, 58),
    new THREE.Vector3(22, -0.2, 48),
    new THREE.Vector3(62, 0.4, 8),
    new THREE.Vector3(96, -0.4, -32),
  ]),
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-68, 0.2, -52),
    new THREE.Vector3(-18, -0.4, -38),
    new THREE.Vector3(28, 0.5, -62),
    new THREE.Vector3(72, -0.2, -42),
    new THREE.Vector3(102, 0.3, -8),
  ]),
] as const;

/** Three curved dust lanes in the galactic plane — rotate with parent disk group. */
export default function DustLanes() {
  const dustTex = useMemo(() => {
    const tex = createDustSmokeTexture(256);
    tex.premultiplyAlpha = true;
    return tex;
  }, []);

  const tubes = useMemo(
    () =>
      DUST_CURVES.map((curve, i) => {
        const geo = new THREE.TubeGeometry(curve, 72, 2.8 + i * 0.4, 6, false);
        const mat = new THREE.MeshBasicMaterial({
          map: dustTex,
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
          blending: THREE.MultiplyBlending,
          premultipliedAlpha: true,
          toneMapped: false,
        });
        return { geo, mat };
      }),
    [dustTex],
  );

  useEffect(() => {
    return () => {
      tubes.forEach(({ geo, mat }) => {
        geo.dispose();
        mat.dispose();
      });
      dustTex.dispose();
    };
  }, [tubes, dustTex]);

  return (
    <group raycast={() => null}>
      {tubes.map(({ geo, mat }, i) => (
        <mesh key={`dust-lane-${i}`} geometry={geo} material={mat} />
      ))}
    </group>
  );
}
