"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BookThemeColors } from "@/lib/book-theme-colors";
import { PAGE_W, PAGE_H, SPINE_W } from "@/components/book/BookThreeModel";

interface BookRibbonProps {
  colors: BookThemeColors;
  hovered: boolean;
}

export default function BookRibbon({ colors, hovered }: BookRibbonProps) {
  const ribbonRef = useRef<THREE.Mesh>(null);
  const hoverRef = useRef(0);

  useFrame((state) => {
    if (!ribbonRef.current) return;
    hoverRef.current += (hovered ? 1 : 0 - hoverRef.current) * 0.08;
    const t = state.clock.elapsedTime;
    const sway = Math.sin(t * 2.2) * 0.06 * hoverRef.current;
    const flutter = Math.sin(t * 5.5) * 0.03 * hoverRef.current;
    ribbonRef.current.rotation.z = sway;
    ribbonRef.current.rotation.x = -0.15 + flutter;
  });

  const ribbonW = SPINE_W * 0.55;
  const ribbonH = PAGE_H * 0.22;

  return (
    <group position={[0, PAGE_H / 2 - ribbonH * 0.35, 0.012]}>
      <mesh ref={ribbonRef} position={[0, 0, 0]}>
        <planeGeometry args={[ribbonW, ribbonH, 1, 4]} />
        <meshStandardMaterial
          color={colors.ribbon}
          emissive={colors.ribbonHighlight}
          emissiveIntensity={0.15}
          roughness={0.55}
          metalness={0.12}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -ribbonH * 0.38, -0.002]} rotation={[0.3, 0, 0]}>
        <planeGeometry args={[ribbonW * 0.85, ribbonH * 0.45, 1, 2]} />
        <meshStandardMaterial
          color={colors.ribbon}
          transparent
          opacity={0.85}
          roughness={0.6}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
