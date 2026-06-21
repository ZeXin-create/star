"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createGlowTexture } from "@/lib/galaxy-textures";
import { useGalaxyBackgroundLod } from "@/hooks/useGalaxyBackgroundLod";
import { GALAXY_LOD_DETAIL } from "@/lib/galaxy-performance-config";

const NURSERY_COUNT = 6;

function seededRandom(seed: number): () => number {
  let s = seed % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

interface NurseryDef {
  position: THREE.Vector3;
  scale: number;
  color: THREE.Color;
}

function buildNurseries(): NurseryDef[] {
  const rng = seededRandom(3319);
  const list: NurseryDef[] = [];

  for (let i = 0; i < NURSERY_COUNT; i++) {
    const arm = i % 2;
    const t = 0.28 + rng() * 0.58;
    const r = 68 + rng() * 26;
    const theta = arm * Math.PI + t * Math.PI * 2.15 + rng() * 0.12;
    const y = (rng() * 2 - 1) * 2.5;
    const hue = 330 + rng() * 25;
    list.push({
      position: new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r),
      scale: 1.2 + rng() * 1.3,
      color: new THREE.Color().setHSL(hue / 360, 0.82, 0.58),
    });
  }

  return list;
}

/** Pink HII-region glow sprites along spiral arms (world-fixed). */
export default function StarNurseries() {
  const groupRef = useRef<THREE.Group>(null);
  useGalaxyBackgroundLod(groupRef, undefined, GALAXY_LOD_DETAIL);

  const nurseries = useMemo(() => buildNurseries(), []);
  const glowTex = useMemo(() => createGlowTexture(128), []);

  const sprites = useMemo(
    () =>
      nurseries.map((n) => {
        const mat = new THREE.SpriteMaterial({
          map: glowTex,
          color: n.color,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(n.position);
        sprite.scale.set(n.scale, n.scale, 1);
        return sprite;
      }),
    [nurseries, glowTex],
  );

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    sprites.forEach((s) => group.add(s));
    return () => {
      sprites.forEach((s) => {
        group.remove(s);
        s.material.dispose();
      });
      glowTex.dispose();
    };
  }, [sprites, glowTex]);

  return <group ref={groupRef} raycast={() => null} />;
}
