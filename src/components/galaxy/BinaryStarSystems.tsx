"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  applyBinaryOrbit,
  binaryOrbitRingPoints,
  detectBinaryStarPairs,
  type BinaryStarPair,
} from "@/lib/galaxy-binary-stars";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

interface BinaryStarSystemsProps {
  planets: StarChainPlanet[];
}

export default function BinaryStarSystems({ planets }: BinaryStarSystemsProps) {
  const pairs = useMemo(() => detectBinaryStarPairs(planets), [planets]);
  const linesRef = useRef<THREE.Line[]>([]);
  const groupRef = useRef<THREE.Group>(null);

  const orbitLines = useMemo(() => {
    return pairs.map((pair) => {
      const pts = binaryOrbitRingPoints(pair, 40);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineDashedMaterial({
        color: new THREE.Color("#fcd34d"),
        transparent: true,
        opacity: 0.45,
        dashSize: 0.28,
        gapSize: 0.18,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      line.computeLineDistances();
      return line;
    });
  }, [pairs]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    orbitLines.forEach((l) => group.add(l));
    linesRef.current = orbitLines;
    return () => {
      orbitLines.forEach((l) => {
        group.remove(l);
        l.geometry.dispose();
        (l.material as THREE.Material).dispose();
      });
    };
  }, [orbitLines]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    pairs.forEach((pair) => applyBinaryOrbit(pair, planets, t));
  });

  if (pairs.length === 0) return null;

  return <group ref={groupRef} raycast={() => null} />;
}

export type { BinaryStarPair };
