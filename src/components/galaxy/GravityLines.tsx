"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GravityPairResult } from "@/lib/galaxy-compute-pure";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

const PHOTON_GEO = new THREE.SphereGeometry(0.05, 4, 4);

interface GravityPhoton {
  from: THREE.Vector3;
  to: THREE.Vector3;
  phase: number;
  speed: number;
}

interface GravityLinesProps {
  planets: StarChainPlanet[];
  pairs: GravityPairResult[];
}

export default function GravityLines({ planets, pairs }: GravityLinesProps) {
  const { lines, photons } = useMemo(() => {
    const lineList: THREE.Line[] = [];
    const photonList: GravityPhoton[] = [];

    pairs.forEach((pair, idx) => {
      const a = planets[pair.from].position;
      const b = planets[pair.to].position;
      const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
      const mat = new THREE.LineDashedMaterial({
        color: new THREE.Color("#94a3b8"),
        transparent: true,
        opacity: 0.22,
        dashSize: 0.35,
        gapSize: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      line.computeLineDistances();
      lineList.push(line);

      photonList.push({
        from: a.clone(),
        to: b.clone(),
        phase: (idx % 10) * 0.1,
        speed: 0.12 + (idx % 5) * 0.03,
      });
    });

    return { lines: lineList, photons: photonList };
  }, [pairs, planets]);

  const photonRefs = useRef<(THREE.Mesh | null)[]>([]);
  const temp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    return () => {
      lines.forEach((line) => {
        line.geometry.dispose();
        (line.material as THREE.Material).dispose();
      });
    };
  }, [lines]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    photons.forEach((p, i) => {
      const mesh = photonRefs.current[i];
      if (!mesh) return;
      const u = (p.phase + t * p.speed) % 1;
      temp.lerpVectors(p.from, p.to, u);
      mesh.position.copy(temp);
    });
  });

  if (pairs.length === 0) return null;

  return (
    <group>
      {lines.map((line, i) => (
        <primitive key={`grav-line-${i}`} object={line} />
      ))}
      {photons.map((_, i) => (
        <mesh
          key={`grav-photon-${i}`}
          ref={(el) => {
            photonRefs.current[i] = el;
          }}
          geometry={PHOTON_GEO}
        >
          <meshBasicMaterial
            color="#bae6fd"
            transparent
            opacity={0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
