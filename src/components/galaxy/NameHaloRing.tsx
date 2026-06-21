"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { activityToColor, type StarChainPlanet } from "@/lib/galaxy-star-chain-mock";
import { createRingCharTexture } from "@/lib/galaxy-textures";

const BURST_DURATION = 0.95;
const PARTICLE_GEO = new THREE.SphereGeometry(0.04, 6, 6);

interface CharSlot {
  char: string;
  angle: number;
  texture: THREE.CanvasTexture;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
}

export type NameHaloPhase = "off" | "ring" | "burst";

interface NameHaloRingProps {
  planet: StarChainPlanet | null;
  phase: NameHaloPhase;
  onBurstComplete: () => void;
}

function planetScale(activity: number): number {
  return 0.22 + activity * 0.28;
}

export default function NameHaloRing({
  planet,
  phase,
  onBurstComplete,
}: NameHaloRingProps) {
  const ringRef = useRef<THREE.Group>(null);
  const burstGroupRef = useRef<THREE.Group>(null);
  const burstParticlesRef = useRef<BurstParticle[]>([]);
  const burstStartRef = useRef(0);
  const burstActiveRef = useRef(false);

  const scale = planet ? planetScale(planet.activity) : 1;
  const ringRadius = scale * 1.85;
  const charScale = scale * 0.42;

  const chars = useMemo<CharSlot[]>(() => {
    if (!planet) return [];
    const nickname = planet.nickname;
    const hex = `#${activityToColor(planet.activity, new THREE.Color()).getHexString()}`;
    return [...nickname].map((char, i) => ({
      char,
      angle: (i / nickname.length) * Math.PI * 2,
      texture: createRingCharTexture(char, hex),
    }));
  }, [planet]);

  useEffect(() => {
    return () => chars.forEach((c) => c.texture.dispose());
  }, [chars]);

  const clearBurstParticles = () => {
    const group = burstGroupRef.current;
    burstParticlesRef.current.forEach((p) => {
      group?.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    });
    burstParticlesRef.current = [];
  };

  useLayoutEffect(() => {
    if (phase !== "burst" || !planet || chars.length === 0) {
      burstActiveRef.current = false;
      clearBurstParticles();
      return;
    }

    const group = burstGroupRef.current;
    if (!group) return;

    clearBurstParticles();
    const planetColor = activityToColor(planet.activity);

    chars.forEach((slot) => {
      const x = Math.cos(slot.angle) * ringRadius;
      const z = Math.sin(slot.angle) * ringRadius;
      for (let i = 0; i < 4; i++) {
        const mesh = new THREE.Mesh(
          PARTICLE_GEO,
          new THREE.MeshBasicMaterial({
            color: planetColor,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          }),
        );
        mesh.position.set(x, 0, z);
        group.add(mesh);
        const dir = new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.3) * 2,
          (Math.random() - 0.5) * 2,
        ).normalize();
        burstParticlesRef.current.push({
          mesh,
          velocity: dir.multiplyScalar(0.8 + Math.random() * 1.2),
        });
      }
    });

    burstStartRef.current = performance.now();
    burstActiveRef.current = true;
  }, [phase, planet, chars, ringRadius]);

  useFrame((_, delta) => {
    if (phase === "ring" && ringRef.current) {
      ringRef.current.rotation.y += delta * 1.1;
    }

    if (!burstActiveRef.current || phase !== "burst") return;

    const elapsed = (performance.now() - burstStartRef.current) / 1000;
    const life = Math.max(0, 1 - elapsed / BURST_DURATION);

    burstParticlesRef.current.forEach((p) => {
      p.mesh.position.addScaledVector(p.velocity, delta);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = life * 0.85;
      p.mesh.scale.setScalar(0.6 + life * 0.8);
    });

    if (elapsed >= BURST_DURATION) {
      burstActiveRef.current = false;
      clearBurstParticles();
      onBurstComplete();
    }
  });

  if (!planet || phase === "off") return null;

  return (
    <group position={planet.position}>
      {phase === "ring" && (
        <group ref={ringRef}>
          {chars.map((slot, i) => {
            const x = Math.cos(slot.angle) * ringRadius;
            const z = Math.sin(slot.angle) * ringRadius;
            return (
              <sprite
                key={`${planet.id}-char-${i}`}
                position={[x, 0, z]}
                scale={[charScale, charScale, 1]}
                raycast={() => null}
              >
                <spriteMaterial
                  map={slot.texture}
                  transparent
                  depthWrite={false}
                  toneMapped={false}
                />
              </sprite>
            );
          })}
        </group>
      )}

      {phase === "burst" && <group ref={burstGroupRef} />}
    </group>
  );
}
