"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GalaxyDiaryEntry } from "@/lib/galaxy-diary-storage";
import { createDiaryFloatTexture, createWishFloatTexture } from "@/lib/galaxy-textures";

const MAX_FLOAT = 8;

interface FloatingDiaryTextsProps {
  entries: GalaxyDiaryEntry[];
}

export default function FloatingDiaryTexts({ entries }: FloatingDiaryTextsProps) {
  const groupRef = useRef<THREE.Group>(null);

  const sprites = useMemo(() => {
    return entries.slice(0, MAX_FLOAT).map((entry, i) => {
      const label = entry.floatLabel ?? entry.text;
      const isWish = entry.kind === "wish";
      const tex = isWish ? createWishFloatTexture(label) : createDiaryFloatTexture(label);
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: isWish ? 0.72 : 0.55,
        depthWrite: false,
        toneMapped: false,
      });
      const sprite = new THREE.Sprite(mat);
      const angle = (i / MAX_FLOAT) * Math.PI * 2;
      const r = 2.5 + (i % 3) * 0.8;
      sprite.position.set(Math.cos(angle) * r, (i % 4) * 0.5 - 0.5, Math.sin(angle) * r);
      sprite.scale.set(isWish ? 2.8 : 2.2, isWish ? 0.6 : 0.55, 1);
      sprite.userData.phase = i * 1.3;
      sprite.userData.baseY = sprite.position.y;
      sprite.userData.tex = tex;
      return sprite;
    });
  }, [entries]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    sprites.forEach((s) => group.add(s));
    return () => {
      sprites.forEach((s) => {
        group.remove(s);
        (s.userData.tex as THREE.Texture).dispose();
        s.material.dispose();
      });
    };
  }, [sprites]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    sprites.forEach((sprite) => {
      const phase = sprite.userData.phase as number;
      const baseY = sprite.userData.baseY as number;
      sprite.position.y = baseY + Math.sin(t * 0.35 + phase) * 0.25;
      sprite.position.x += Math.sin(t * 0.12 + phase) * 0.0008;
      sprite.rotation.z = Math.sin(t * 0.2 + phase) * 0.05;
    });
  });

  if (entries.length === 0) return null;

  return <group ref={groupRef} position={[0, 0, -2]} raycast={() => null} />;
}
