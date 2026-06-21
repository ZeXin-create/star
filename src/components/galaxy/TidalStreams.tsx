"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGalaxyBackgroundLod } from "@/hooks/useGalaxyBackgroundLod";
import { GALAXY_LOD_DETAIL } from "@/lib/galaxy-performance-config";

const STREAM_COUNT = 2;
const PARTICLES_PER_STREAM = 200;
const HALO_R = 130;
const DISK_R = 90;

interface StreamParticle {
  stream: number;
  u: number;
  y: number;
  drift: number;
}

function buildStreamParticles(): {
  geometry: THREE.BufferGeometry;
  particles: StreamParticle[];
} {
  const total = STREAM_COUNT * PARTICLES_PER_STREAM;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const blue = new THREE.Color().setHSL(210 / 360, 0.55, 0.72);
  const particles: StreamParticle[] = [];

  for (let s = 0; s < STREAM_COUNT; s++) {
    const baseAngle = s * Math.PI + 0.65;
    for (let i = 0; i < PARTICLES_PER_STREAM; i++) {
      const u = i / (PARTICLES_PER_STREAM - 1);
      const idx = s * PARTICLES_PER_STREAM + i;
      const i3 = idx * 3;
      const r = THREE.MathUtils.lerp(HALO_R, DISK_R, u);
      const angle = baseAngle + u * 0.85;
      const y = (Math.random() * 2 - 1) * 3.5;
      positions[i3] = Math.cos(angle) * r;
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(angle) * r;

      const shade = 0.78 + Math.random() * 0.28;
      colors[i3] = blue.r * shade;
      colors[i3 + 1] = blue.g * shade;
      colors[i3 + 2] = blue.b * shade;

      particles.push({ stream: s, u, y, drift: (Math.random() - 0.5) * 0.15 });
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return { geometry, particles };
}

/** Sparse tidal tail streams from halo edge toward the disk. */
export default function TidalStreams() {
  const groupRef = useRef<THREE.Group>(null);
  useGalaxyBackgroundLod(groupRef, undefined, GALAXY_LOD_DETAIL);

  const { geometry, particles } = useMemo(() => buildStreamParticles(), []);
  const posAttr = useMemo(
    () => geometry.getAttribute("position") as THREE.BufferAttribute,
    [geometry],
  );

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.42,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const streamPhase = [t * 0.07, t * 0.055 + 1.2];

    particles.forEach((p, idx) => {
      const phase = streamPhase[p.stream];
      const ecc = 0.12;
      const theta = phase + p.u * Math.PI * 1.6 + p.drift;
      const r =
        THREE.MathUtils.lerp(HALO_R, DISK_R, p.u) *
        (1 + ecc * Math.sin(theta * 2 + p.stream));
      const i3 = idx * 3;
      posAttr.array[i3] = Math.cos(theta) * r;
      posAttr.array[i3 + 1] = p.y + Math.sin(t * 0.35 + p.u * 6) * 0.25;
      posAttr.array[i3 + 2] = Math.sin(theta) * r;
    });
    posAttr.needsUpdate = true;
  });

  return (
    <group ref={groupRef} raycast={() => null}>
      <points geometry={geometry} material={material} />
    </group>
  );
}
