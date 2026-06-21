"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  buildLinkCurve,
  type StarChainLink,
  type StarChainPlanet,
} from "@/lib/galaxy-star-chain-mock";
import { GALAXY_LOD_LINKS } from "@/lib/galaxy-performance-config";
import { LinkParticleAudioEngine } from "@/lib/galaxy-link-audio";
import { beatToFlowMultiplier, sampleGalaxyBeat } from "@/lib/galaxy-beat-analyzer";

const PARTICLE_GEO = new THREE.SphereGeometry(0.08, 6, 6);

interface LinkParticle {
  curve: THREE.CatmullRomCurve3;
  phase: number;
  speed: number;
  color: THREE.Color;
  linkIndex: number;
}

interface LinkBundle {
  line: THREE.Line;
  mid: THREE.Vector3;
  group: THREE.Group;
  particles: LinkParticle[];
}

interface StarLinksWithParticlesProps {
  planets: StarChainPlanet[];
  links: StarChainLink[];
}

export default function StarLinksWithParticles({
  planets,
  links,
}: StarLinksWithParticlesProps) {
  const { camera } = useThree();
  const lineMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: "#60a5fa",
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const bundles = useMemo(() => {
    const result: LinkBundle[] = [];

    links.forEach((link, linkIdx) => {
      const a = planets[link.from].position;
      const b = planets[link.to].position;
      const curve = buildLinkCurve(a, b);
      const pts = curve.getPoints(16);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, lineMaterial);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const group = new THREE.Group();
      group.add(line);

      const parts: LinkParticle[] = [];
      const count = 2 + (linkIdx % 3);
      const gold = linkIdx % 3 === 0;
      for (let pi = 0; pi < count; pi++) {
        parts.push({
          curve,
          phase: pi / count,
          speed: 0.07 + (pi % 3) * 0.025,
          color: new THREE.Color(gold ? "#fcd34d" : "#93c5fd"),
          linkIndex: linkIdx,
        });
      }

      result.push({ line, mid, group, particles: parts });
    });

    return result;
  }, [planets, links, lineMaterial]);

  const flatParticles = useMemo(() => bundles.flatMap((b) => b.particles), [bundles]);

  const particleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const tempPoint = useMemo(() => new THREE.Vector3(), []);
  const audioRef = useRef<LinkParticleAudioEngine | null>(null);

  useEffect(() => {
    const engine = new LinkParticleAudioEngine();
    audioRef.current = engine;
    engine.ensure(flatParticles.length);

    const unlock = () => {
      void engine.unlock();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      engine.dispose();
      audioRef.current = null;
    };
  }, [flatParticles.length]);

  useEffect(() => {
    return () => {
      bundles.forEach((b) => b.line.geometry.dispose());
      lineMaterial.dispose();
    };
  }, [bundles, lineMaterial]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const engine = audioRef.current;
    const camPos = camera.position;
    const flowMul = beatToFlowMultiplier(sampleGalaxyBeat());

    bundles.forEach((bundle) => {
      const linkVisible = camPos.distanceTo(bundle.mid) <= GALAXY_LOD_LINKS;
      bundle.group.visible = linkVisible;
    });

    flatParticles.forEach((p, i) => {
      const mesh = particleRefs.current[i];
      if (!mesh) return;
      const bundle = bundles[p.linkIndex];
      if (!bundle.group.visible) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const u = (p.phase + t * p.speed * flowMul) % 1;
      p.curve.getPoint(u, tempPoint);
      mesh.position.copy(tempPoint);
      const flicker = 0.82 + Math.sin(t * 4 + i) * 0.14 + flowMul * 0.06;
      mesh.scale.setScalar(flicker);
      engine?.updateSlot(i, tempPoint, camPos);
    });
  });

  return (
    <group>
      {bundles.map((bundle, i) => (
        <primitive key={`link-bundle-${i}`} object={bundle.group} />
      ))}
      {flatParticles.map((p, i) => (
        <mesh
          key={`particle-${i}`}
          ref={(el) => {
            particleRefs.current[i] = el;
          }}
          geometry={PARTICLE_GEO}
        >
          <meshBasicMaterial
            color={p.color}
            transparent
            opacity={0.88}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
