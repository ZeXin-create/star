"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";
import { createSpeechBubbleTexture } from "@/lib/galaxy-textures";

const SHOW_DURATION = 3;
const FADE_DURATION = 0.6;

interface PlanetSpeechBubbleProps {
  planet: StarChainPlanet | null;
  visible: boolean;
  onHidden: () => void;
}

function planetScale(activity: number): number {
  return 0.22 + activity * 0.28;
}

export default function PlanetSpeechBubble({
  planet,
  visible,
  onHidden,
}: PlanetSpeechBubbleProps) {
  const spriteRef = useRef<THREE.Sprite>(null);
  const startRef = useRef(0);
  const [active, setActive] = useState(false);

  const tex = useMemo(() => {
    if (!planet) return null;
    return createSpeechBubbleTexture(planet.nickname, planet.starSentence);
  }, [planet]);

  useEffect(() => {
    if (!visible || !planet) {
      setActive(false);
      return;
    }
    startRef.current = performance.now();
    setActive(true);
  }, [visible, planet]);

  useEffect(() => () => tex?.dispose(), [tex]);

  useFrame(() => {
    if (!active || !spriteRef.current || !planet) return;

    const elapsed = (performance.now() - startRef.current) / 1000;
    const scale = planetScale(planet.activity);
    spriteRef.current.position.set(
      planet.position.x,
      planet.position.y + scale * 1.5,
      planet.position.z,
    );

    const mat = spriteRef.current.material as THREE.SpriteMaterial;
    if (elapsed < SHOW_DURATION) {
      mat.opacity = 1;
    } else if (elapsed < SHOW_DURATION + FADE_DURATION) {
      mat.opacity = 1 - (elapsed - SHOW_DURATION) / FADE_DURATION;
    } else {
      mat.opacity = 0;
      setActive(false);
      onHidden();
    }
  });

  if (!planet || !tex || !active) return null;

  const scale = planetScale(planet.activity);

  return (
    <sprite ref={spriteRef} scale={[scale * 3.2, scale * 1.25, 1]} raycast={() => null}>
      <spriteMaterial
        map={tex}
        transparent
        opacity={1}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}
