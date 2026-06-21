"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

const METEOR_DURATION = 1;
const WISH_METEOR_DURATION = 1.2;
const MIN_INTERVAL = 30;
const MAX_INTERVAL = 60;
const PASS_RADIUS = 1.8;
const BOOST_DURATION = 0.8;

interface ActiveMeteor {
  start: THREE.Vector3;
  end: THREE.Vector3;
  startTime: number;
  duration: number;
  isWish: boolean;
}

export interface WishMeteorTrail {
  start: THREE.Vector3;
  end: THREE.Vector3;
}

export type WishMeteorQueueRef = React.MutableRefObject<WishMeteorTrail[]>;

export type HaloBoostRef = React.MutableRefObject<Map<number, number>>;

interface MeteorShowerProps {
  planets: StarChainPlanet[];
  haloBoosts: HaloBoostRef;
  wishQueueRef?: WishMeteorQueueRef;
}

export default function MeteorShower({
  planets,
  haloBoosts,
  wishQueueRef,
}: MeteorShowerProps) {
  const headRef = useRef<THREE.Sprite>(null);
  const trailLineRef = useRef<THREE.Line>(null);
  const meteorRef = useRef<ActiveMeteor | null>(null);
  const nextSpawnRef = useRef(performance.now() + randInterval() * 1000);

  const glowTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.4, "#fde68a");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const wishGlowTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.35, "#fbbf24");
    g.addColorStop(0.7, "#f472b6");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const trailGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const trailMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: "#fef3c7",
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const wishTrailMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: "#fcd34d",
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const trailLine = useMemo(
    () => new THREE.Line(trailGeo, trailMat),
    [trailGeo, trailMat],
  );

  useEffect(() => {
    trailLine.visible = false;
    return () => {
      glowTex.dispose();
      wishGlowTex.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      wishTrailMat.dispose();
      trailLine.geometry.dispose();
    };
  }, [glowTex, wishGlowTex, trailGeo, trailMat, wishTrailMat, trailLine]);

  useFrame(() => {
    const now = performance.now();

    if (!meteorRef.current) {
      const queue = wishQueueRef?.current;
      if (queue && queue.length > 0) {
        const wish = queue.shift()!;
        meteorRef.current = {
          start: wish.start.clone(),
          end: wish.end.clone(),
          startTime: now,
          duration: WISH_METEOR_DURATION,
          isWish: true,
        };
      } else if (now >= nextSpawnRef.current) {
        const bounds = 22;
        const start = new THREE.Vector3(
          (Math.random() - 0.5) * bounds * 2,
          (Math.random() - 0.5) * bounds,
          (Math.random() - 0.5) * bounds * 2,
        );
        const dir = new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 0.6,
          (Math.random() - 0.5) * 2,
        ).normalize();
        const end = start.clone().add(dir.multiplyScalar(18 + Math.random() * 14));
        meteorRef.current = {
          start,
          end,
          startTime: now,
          duration: METEOR_DURATION,
          isWish: false,
        };
        nextSpawnRef.current = now + randInterval() * 1000;
      }
    }

    const active = meteorRef.current;
    if (!active || !headRef.current) return;

    const u = Math.min(1, (now - active.startTime) / 1000 / active.duration);
    const pos = active.start.clone().lerp(active.end, u);
    headRef.current.position.copy(pos);
    headRef.current.visible = u < 1;

    const spriteMat = headRef.current.material as THREE.SpriteMaterial;
    spriteMat.map = active.isWish ? wishGlowTex : glowTex;
    spriteMat.opacity = active.isWish ? 1 - u * 0.15 : 1 - u * 0.3;
    headRef.current.scale.setScalar(active.isWish ? 0.55 : 0.35);

    const tail = pos
      .clone()
      .lerp(active.start, Math.max(0, u - (active.isWish ? 0.22 : 0.15)));
    trailGeo.setFromPoints([tail, pos]);
    trailLine.material = active.isWish ? wishTrailMat : trailMat;
    if (trailLineRef.current) trailLineRef.current.visible = u < 1;

    planets.forEach((p) => {
      if (pos.distanceTo(p.position) < PASS_RADIUS) {
        haloBoosts.current.set(p.id, now + BOOST_DURATION * 1000);
      }
    });

    if (u >= 1) {
      meteorRef.current = null;
      headRef.current.visible = false;
      if (trailLineRef.current) trailLineRef.current.visible = false;
    }
  });

  return (
    <group raycast={() => null}>
      <primitive ref={trailLineRef} object={trailLine} />
      <sprite ref={headRef} visible={false} scale={[0.35, 0.35, 1]}>
        <spriteMaterial
          map={glowTex}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}

function randInterval(): number {
  return MIN_INTERVAL + Math.random() * (MAX_INTERVAL - MIN_INTERVAL);
}
