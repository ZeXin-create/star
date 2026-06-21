"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  GALAXY_LOD_ASTEROID,
  GALAXY_LOD_DOT,
  getPlanetLodTier,
} from "@/lib/galaxy-performance-config";
import type {
  StarChainAsteroidBelt,
  StarChainPlanet,
} from "@/lib/galaxy-star-chain-mock";

function buildBeltGeometry(
  belt: StarChainAsteroidBelt,
  seed: number,
): THREE.BufferGeometry {
  const count = belt.particleCount;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const rng = (i: number) => ((seed * 9301 + i * 49297) % 233280) / 233280;

  for (let i = 0; i < count; i++) {
    const angle = rng(i * 3) * Math.PI * 2;
    const r = belt.innerRadius + rng(i * 5 + 1) * (belt.outerRadius - belt.innerRadius);
    const y = (rng(i * 7 + 2) - 0.5) * 0.08;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * r;

    const gray = 0.28 + rng(i * 11) * 0.22;
    colors[i * 3] = gray;
    colors[i * 3 + 1] = gray * 0.95;
    colors[i * 3 + 2] = gray * 1.05;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

interface AsteroidBeltProps {
  planet: StarChainPlanet;
  parentScale: number;
}

export default function AsteroidBelt({ planet, parentScale }: AsteroidBeltProps) {
  const belt = planet.asteroidBelt;
  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const { camera } = useThree();

  const geometry = useMemo(() => {
    if (!belt) return null;
    return buildBeltGeometry(belt, planet.id * 131);
  }, [belt, planet.id]);

  useEffect(() => {
    return () => geometry?.dispose();
  }, [geometry]);

  useFrame(() => {
    if (!belt || !groupRef.current) return;
    const dist = camera.position.distanceTo(planet.position);
    const tier = getPlanetLodTier(dist);
    groupRef.current.visible =
      tier === "full" && dist <= GALAXY_LOD_ASTEROID && dist <= GALAXY_LOD_DOT;
    groupRef.current.rotation.y += belt.rotationSpeed;
  });

  if (!belt || !geometry) return null;

  return (
    <group ref={groupRef} rotation={[belt.tiltX, 0, belt.tiltZ]} scale={parentScale}>
      <points ref={pointsRef} geometry={geometry} raycast={() => null}>
        <pointsMaterial
          size={0.035}
          vertexColors
          transparent
          opacity={0.55}
          depthWrite={false}
          sizeAttenuation
          toneMapped={false}
        />
      </points>
    </group>
  );
}
