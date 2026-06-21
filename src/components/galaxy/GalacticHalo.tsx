"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useGalaxyBackgroundLod } from "@/hooks/useGalaxyBackgroundLod";

const HALO_COUNT = 400;
const HALO_MIN_R = 120;
const HALO_MAX_R = 160;

function buildHaloGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array(HALO_COUNT * 3);
  const colors = new Float32Array(HALO_COUNT * 3);
  const sizes = new Float32Array(HALO_COUNT);
  const base = new THREE.Color().setHSL(20 / 360, 0.7, 0.6);

  for (let i = 0; i < HALO_COUNT; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = HALO_MIN_R + Math.random() * (HALO_MAX_R - HALO_MIN_R);
    const i3 = i * 3;
    positions[i3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = r * Math.cos(phi);
    positions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const shade = 0.82 + Math.random() * 0.28;
    colors[i3] = base.r * shade;
    colors[i3 + 1] = base.g * shade;
    colors[i3 + 2] = base.b * shade;
    sizes[i] = 0.35 + Math.random() * 1.1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  return geo;
}

/** Static spherical halo of old orange-red stars. */
export default function GalacticHalo() {
  const groupRef = useRef<THREE.Group>(null);
  useGalaxyBackgroundLod(groupRef);

  const geometry = useMemo(() => buildHaloGeometry(), []);
  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.75,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.6,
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

  return (
    <group ref={groupRef} raycast={() => null}>
      <points geometry={geometry} material={material} />
    </group>
  );
}
