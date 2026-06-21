"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  activityToColor,
  isPlanetDormant,
  type StarChainPlanet,
} from "@/lib/galaxy-star-chain-mock";
import { GALAXY_LOD_DOT, GALAXY_LOD_HIDE } from "@/lib/galaxy-performance-config";
import { GALAXY_RIM_GLOW } from "@/lib/galaxy-atmosphere-config";
import type { HaloBoostRef } from "@/components/galaxy/MeteorShower";
import { createRimGlowTexture } from "@/lib/galaxy-textures";

function planetScale(activity: number): number {
  return 0.22 + activity * 0.28;
}

interface PlanetRimGlowProps {
  planets: StarChainPlanet[];
  haloBoosts?: HaloBoostRef;
}

/** Rim bloom for active planets only; fades with camera distance. */
export default function PlanetRimGlow({ planets, haloBoosts }: PlanetRimGlowProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const rimTex = useMemo(() => createRimGlowTexture(96), []);

  const sprites = useMemo(() => {
    return planets
      .filter((p) => !isPlanetDormant(p))
      .map((p) => {
        const color = activityToColor(p.activity);
        const mat = new THREE.SpriteMaterial({
          map: rimTex,
          color,
          transparent: true,
          opacity: GALAXY_RIM_GLOW.maxOpacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(p.position);
        const scale = planetScale(p.activity) * GALAXY_RIM_GLOW.scaleMul;
        sprite.scale.set(scale, scale, 1);
        sprite.userData.planetId = p.id;
        sprite.userData.planetPos = p.position.clone();
        sprite.userData.baseScale = scale;
        return sprite;
      });
  }, [planets, rimTex]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    sprites.forEach((s) => group.add(s));
    return () => {
      sprites.forEach((s) => {
        group.remove(s);
        s.material.dispose();
      });
    };
  }, [sprites]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const now = performance.now();
    sprites.forEach((sprite, i) => {
      const planetId = sprite.userData.planetId as number;
      const planet = planets.find((p) => p.id === planetId);
      const pos = planet?.position ?? (sprite.userData.planetPos as THREE.Vector3);
      if (planet) sprite.userData.planetPos = planet.position;

      const dist = camera.position.distanceTo(pos);
      sprite.visible = dist <= GALAXY_LOD_DOT && dist <= GALAXY_LOD_HIDE;

      const boostUntil = haloBoosts?.current.get(planetId) ?? 0;
      const boost = now < boostUntil ? 1.5 : 1;

      const { nearDist, farDist, minOpacity, maxOpacity } = GALAXY_RIM_GLOW;
      const falloff = THREE.MathUtils.clamp(
        1 - (dist - nearDist) / (farDist - nearDist),
        0,
        1,
      );
      const pulse = 1 + Math.sin(t * 1.8 + i * 0.4) * 0.08;
      const base = sprite.userData.baseScale as number;
      sprite.scale.set(base * pulse * boost, base * pulse * boost, 1);
      (sprite.material as THREE.SpriteMaterial).opacity =
        (minOpacity + (maxOpacity - minOpacity) * falloff) * boost;
    });
  });

  return <group ref={groupRef} />;
}
