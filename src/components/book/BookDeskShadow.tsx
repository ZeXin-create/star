"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { BookThemeColors } from "@/lib/book-theme-colors";
import { PAGE_H } from "@/components/book/BookThreeModel";

interface BookDeskShadowProps {
  rightPivotRef: React.RefObject<THREE.Group | null>;
  bookGroupRef: React.RefObject<THREE.Group | null>;
  themeColors: BookThemeColors;
}

/** Desk shadow that shrinks and shifts while the book tilts or a page flips. */
export default function BookDeskShadow({
  rightPivotRef,
  bookGroupRef,
  themeColors,
}: BookDeskShadowProps) {
  const mainRef = useRef<THREE.Mesh>(null);
  const secondaryRef = useRef<THREE.Mesh>(null);
  const accentRef = useRef<THREE.Mesh>(null);

  const softRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const pivot = rightPivotRef.current;
    const book = bookGroupRef.current;
    const main = mainRef.current;
    const secondary = secondaryRef.current;
    const accent = accentRef.current;
    const soft = softRef.current;
    if (!main || !secondary || !accent || !soft) return;

    const flipAngle = pivot ? Math.abs(pivot.rotation.y) : 0;
    const thickness = 0.42 + 0.58 * Math.cos(Math.min(flipAngle, Math.PI));
    const tiltY = book?.rotation.y ?? 0;
    const tiltX = book?.rotation.x ?? 0;

    const offsetX = tiltY * 0.42 + Math.sin(flipAngle) * 0.18;
    const offsetZ = tiltX * 0.28 + Math.cos(flipAngle) * 0.1 - 0.02;
    const baseY = -PAGE_H / 2 - 0.075;

    const mainScaleX = 4.2 * (0.55 + 0.45 * thickness);
    const mainScaleZ = 1.6 * (0.6 + 0.4 * thickness);
    main.scale.set(mainScaleX, mainScaleZ, 1);
    main.position.set(offsetX, baseY, offsetZ);
    (main.material as THREE.MeshBasicMaterial).opacity = 0.22 + 0.38 * thickness;

    const secScaleX = 3.2 * (0.5 + 0.5 * thickness);
    const secScaleZ = 0.9 * (0.65 + 0.35 * thickness);
    secondary.scale.set(secScaleX, secScaleZ, 1);
    secondary.position.set(offsetX * 0.85, baseY + 0.003, offsetZ + 0.15);
    (secondary.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.16 * thickness;

    accent.scale.set(2.5 * thickness, 0.6 * (0.7 + 0.3 * thickness), 1);
    accent.position.set(offsetX * 0.6, baseY + 0.006, offsetZ + 0.5);
    (accent.material as THREE.MeshBasicMaterial).opacity = 0.06 + 0.08 * thickness;

    const softScale = 5.8 * (0.5 + 0.5 * thickness);
    soft.scale.set(softScale, softScale * 0.32, 1);
    soft.position.set(offsetX * 0.5, baseY + 0.001, offsetZ + 0.08);
    (soft.material as THREE.MeshBasicMaterial).opacity = 0.04 + 0.06 * thickness;
  });

  return (
    <group>
      <mesh
        ref={mainRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -PAGE_H / 2 - 0.075, 0]}
      >
        <planeGeometry args={[1, 1, 1, 1]} />
        <meshBasicMaterial color={themeColors.shadow} transparent opacity={0.55} />
      </mesh>
      <mesh
        ref={secondaryRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -PAGE_H / 2 - 0.072, 0.15]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} />
      </mesh>
      <mesh
        ref={accentRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -PAGE_H / 2 - 0.069, 0.5]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={themeColors.shadowAccent} transparent opacity={0.12} />
      </mesh>
      <mesh
        ref={softRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -PAGE_H / 2 - 0.074, 0.08]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={themeColors.shadow} transparent opacity={0.08} />
      </mesh>
    </group>
  );
}
