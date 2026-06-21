"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GraffitiTrail } from "@/hooks/useGalaxyGraffiti";

const TRAIL_TTL_MS = 30_000;

interface StarTrailGraffitiProps {
  trails: GraffitiTrail[];
}

function TrailLine({ trail }: { trail: GraffitiTrail }) {
  const line = useMemo(() => {
    const positions = new Float32Array(trail.points.length * 3);
    trail.points.forEach((p, i) => {
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({
      color: "#fcd34d",
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Line(geometry, material);
  }, [trail.points]);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      line.material.dispose();
    };
  }, [line]);

  useFrame(() => {
    const mat = line.material as THREE.LineBasicMaterial;
    if (!mat) return;
    const age = (Date.now() - trail.created_at * 1000) / TRAIL_TTL_MS;
    mat.opacity = Math.max(0, 1 - age);
  });

  return <primitive object={line} />;
}

export default function StarTrailGraffiti({ trails }: StarTrailGraffitiProps) {
  return (
    <group>
      {trails.map((trail) => (
        <TrailLine key={trail.trail_id} trail={trail} />
      ))}
    </group>
  );
}
