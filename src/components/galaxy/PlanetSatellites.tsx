"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GALAXY_LOD_SATELLITE, getPlanetLodTier } from "@/lib/galaxy-performance-config";
import {
  contrastPlanetColor,
  type StarChainPlanet,
  type StarChainSatellite,
} from "@/lib/galaxy-star-chain-mock";

const SAT_GEO = new THREE.SphereGeometry(1, 8, 8);

interface PlanetSatellitesProps {
  planet: StarChainPlanet;
  parentScale: number;
}

function SatelliteBody({
  satellite,
  parentScale,
  color,
}: {
  satellite: StarChainSatellite;
  parentScale: number;
  color: THREE.Color;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const satScale = parentScale * 0.2;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!ref.current || !groupRef.current) return;
    const angle = satellite.phase + t * satellite.speed;
    ref.current.position.set(
      Math.cos(angle) * satellite.orbitRadius * parentScale,
      Math.sin(angle * 0.7) * 0.12 * parentScale,
      Math.sin(angle) * satellite.orbitRadius * parentScale,
    );
    groupRef.current.rotation.x = satellite.tiltX;
    groupRef.current.rotation.z = satellite.tiltZ;
  });

  return (
    <group ref={groupRef}>
      <mesh
        ref={ref}
        geometry={SAT_GEO}
        scale={satScale}
        castShadow={false}
        receiveShadow={false}
        raycast={() => null}
      >
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.35}
          roughness={0.55}
          metalness={0.08}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function PlanetSatellites({ planet, parentScale }: PlanetSatellitesProps) {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const satColor = useMemo(() => contrastPlanetColor(planet.activity), [planet.activity]);

  useFrame(() => {
    if (!groupRef.current) return;
    const dist = camera.position.distanceTo(planet.position);
    const tier = getPlanetLodTier(dist);
    groupRef.current.visible = tier === "full" && dist <= GALAXY_LOD_SATELLITE;
  });

  if (planet.satellites.length === 0) return null;

  return (
    <group ref={groupRef}>
      {planet.satellites.map((sat, i) => (
        <SatelliteBody
          key={`${planet.id}-sat-${i}`}
          satellite={sat}
          parentScale={parentScale}
          color={satColor}
        />
      ))}
    </group>
  );
}
