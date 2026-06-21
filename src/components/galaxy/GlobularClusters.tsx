"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createGlowTexture } from "@/lib/galaxy-textures";
import { useGalaxyBackgroundLod } from "@/hooks/useGalaxyBackgroundLod";

const CLUSTER_COUNT = 6;
const PARTICLES_PER_CLUSTER = 80;
const CLUSTER_SPREAD = 2.8;

interface ClusterDef {
  center: THREE.Vector3;
  color: THREE.Color;
}

function seededRandom(seed: number): () => number {
  let s = seed % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function buildClusterCenters(): ClusterDef[] {
  const rng = seededRandom(4242);
  const centers: ClusterDef[] = [];

  for (let c = 0; c < CLUSTER_COUNT; c++) {
    let pos: THREE.Vector3 | null = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const dist = 80 + rng() * 40;
      const angle = rng() * Math.PI * 2;
      const y = (rng() * 2 - 1) * 12;
      const candidate = new THREE.Vector3(
        Math.cos(angle) * dist,
        y,
        Math.sin(angle) * dist,
      );
      const tooClose = centers.some((other) => candidate.distanceTo(other.center) < 28);
      if (!tooClose) {
        pos = candidate;
        break;
      }
    }
    if (!pos) {
      const dist = 90 + c * 5;
      pos = new THREE.Vector3(
        Math.cos(c * 1.15) * dist,
        ((c % 3) - 1) * 6,
        Math.sin(c * 1.15) * dist,
      );
    }
    const hue = 28 + rng() * 18;
    centers.push({
      center: pos,
      color: new THREE.Color().setHSL(hue / 360, 0.65, 0.62),
    });
  }

  return centers;
}

function buildClusterGeometry(clusters: ClusterDef[]): THREE.BufferGeometry {
  const total = CLUSTER_COUNT * PARTICLES_PER_CLUSTER;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const tmp = new THREE.Color();

  clusters.forEach((cluster, ci) => {
    const rng = seededRandom(1000 + ci * 137);
    for (let i = 0; i < PARTICLES_PER_CLUSTER; i++) {
      const u = rng();
      const v = rng();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = Math.pow(rng(), 0.55) * CLUSTER_SPREAD;
      const idx = (ci * PARTICLES_PER_CLUSTER + i) * 3;
      positions[idx] = cluster.center.x + r * Math.sin(phi) * Math.cos(theta);
      positions[idx + 1] = cluster.center.y + r * Math.cos(phi);
      positions[idx + 2] = cluster.center.z + r * Math.sin(phi) * Math.sin(theta);

      const shade = 0.75 + rng() * 0.35;
      tmp.copy(cluster.color).multiplyScalar(shade);
      colors[idx] = tmp.r;
      colors[idx + 1] = tmp.g;
      colors[idx + 2] = tmp.b;
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** Six globular star clusters with central glow sprites. */
export default function GlobularClusters() {
  const groupRef = useRef<THREE.Group>(null);
  useGalaxyBackgroundLod(groupRef);

  const clusters = useMemo(() => buildClusterCenters(), []);
  const geometry = useMemo(() => buildClusterGeometry(clusters), [clusters]);
  const glowTex = useMemo(() => createGlowTexture(128), []);

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.45,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  const sprites = useMemo(
    () =>
      clusters.map((cluster) => {
        const mat = new THREE.SpriteMaterial({
          map: glowTex,
          color: cluster.color,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(cluster.center);
        sprite.scale.set(6.5, 6.5, 1);
        return sprite;
      }),
    [clusters, glowTex],
  );

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    sprites.forEach((s) => group.add(s));
    return () => {
      sprites.forEach((s) => {
        group.remove(s);
        s.material.dispose();
      });
      geometry.dispose();
      material.dispose();
      glowTex.dispose();
    };
  }, [sprites, geometry, material, glowTex]);

  return (
    <group ref={groupRef} raycast={() => null}>
      <points geometry={geometry} material={material} />
    </group>
  );
}
