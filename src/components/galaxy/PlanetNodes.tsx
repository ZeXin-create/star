"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import {
  activityToColor,
  isPlanetDormant,
  type StarChainPlanet,
} from "@/lib/galaxy-star-chain-mock";
import {
  GALAXY_DETAIL_PLANET_CAP,
  GALAXY_GEOMETRY,
  GALAXY_LOD_FULL,
  GALAXY_TEXTURE,
  getPlanetLodTier,
} from "@/lib/galaxy-performance-config";
import { createMarbleTexture, createSleepIconTexture } from "@/lib/galaxy-textures";
import { createAtmosphereMaterial } from "@/lib/galaxy-atmosphere-shader";
import { GALAXY_SUN_DIRECTION } from "@/lib/galaxy-atmosphere-config";
import PlanetSatellites from "@/components/galaxy/PlanetSatellites";
import AsteroidBelt from "@/components/galaxy/AsteroidBelt";

const INSTANCE_GEO = new THREE.SphereGeometry(
  1,
  GALAXY_GEOMETRY.planetInstance,
  GALAXY_GEOMETRY.planetInstance,
);
const ATMO_GEO = new THREE.SphereGeometry(
  1,
  GALAXY_GEOMETRY.atmosphere,
  GALAXY_GEOMETRY.atmosphere,
);
const MARK_RING_GEO = new THREE.RingGeometry(1.35, 1.52, 24);
const TEXTURE_SPIN = 0.002;
const DORMANT_COLOR = new THREE.Color("#4b5563");
const DORMANT_EMISSIVE = new THREE.Color("#1f2937");
const COLLISION_COLOR = new THREE.Color("#ef4444");
const MARK_COLOR = new THREE.Color("#fcd34d");

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function planetScale(activity: number): number {
  return 0.22 + activity * 0.28;
}

function setsEqual(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

interface PlanetDetailProps {
  planet: StarChainPlanet;
  hasOrbitRing: boolean;
  hasActivityHalo: boolean;
  isCollisionRing: boolean;
  isStarMarked: boolean;
}

/** Full-detail overlays for a subset of planets (atmo, rings, satellites). */
function PlanetDetail({
  planet,
  hasOrbitRing,
  hasActivityHalo,
  isCollisionRing,
  isStarMarked,
}: PlanetDetailProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const atmoRef = useRef<THREE.Mesh>(null);
  const sleepRef = useRef<THREE.Sprite>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const activityHaloRef = useRef<THREE.Mesh>(null);
  const markRingRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();

  const dormant = isPlanetDormant(planet);
  const marbleTex = useMemo(
    () => createMarbleTexture(planet.id * 997 + 13, GALAXY_TEXTURE.marble, dormant),
    [planet.id, dormant],
  );
  const planetColor = useMemo(() => activityToColor(planet.activity), [planet.activity]);
  const atmoMat = useMemo(
    () =>
      createAtmosphereMaterial(
        planet.activity,
        undefined,
        undefined,
        GALAXY_SUN_DIRECTION,
      ),
    [planet.activity],
  );
  const sleepTex = useMemo(() => (dormant ? createSleepIconTexture() : null), [dormant]);

  const scale = planetScale(planet.activity);
  const atmoScale = scale * 1.1;
  const ringTilt = useMemo(
    () => [Math.PI / 3, planet.id * 0.17, Math.PI / 6] as [number, number, number],
    [planet.id],
  );

  useEffect(() => {
    return () => {
      marbleTex.dispose();
      atmoMat.dispose();
      sleepTex?.dispose();
    };
  }, [marbleTex, atmoMat, sleepTex]);

  useFrame(({ clock }) => {
    if (!dormant) {
      marbleTex.offset.y = (marbleTex.offset.y + TEXTURE_SPIN) % 1;
    }

    const dist = camera.position.distanceTo(planet.position);
    const tier = getPlanetLodTier(dist);
    const isFull = tier === "full";

    if (meshRef.current) meshRef.current.visible = isFull;
    if (atmoRef.current) {
      atmoRef.current.visible = isFull && !dormant;
      atmoRef.current.scale.setScalar(atmoScale);
    }
    if (sleepRef.current) {
      sleepRef.current.visible = isFull && dormant;
      const bob = Math.sin(clock.getElapsedTime() * 1.6 + planet.id) * 0.06 * scale;
      sleepRef.current.position.y = scale * 1.55 + bob;
      const s = scale * 0.85;
      sleepRef.current.scale.set(s, s, 1);
    }
    if (ringRef.current) {
      ringRef.current.visible = isFull && hasOrbitRing && !dormant;
      ringRef.current.rotation.z += 0.004;
      ringRef.current.rotation.x += 0.0015;
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.color.copy(isCollisionRing ? COLLISION_COLOR : planetColor);
      mat.opacity = isCollisionRing ? 0.55 : 0.3;
    }
    if (activityHaloRef.current) {
      activityHaloRef.current.visible = isFull && hasActivityHalo && !dormant;
      activityHaloRef.current.rotation.x += 0.003;
      activityHaloRef.current.rotation.z += 0.002;
      activityHaloRef.current.scale.setScalar(scale);
      const haloMat = activityHaloRef.current.material as THREE.MeshBasicMaterial;
      haloMat.color.copy(planetColor);
    }
    if (markRingRef.current) {
      markRingRef.current.visible = isFull && isStarMarked;
      markRingRef.current.rotation.z += 0.012;
      markRingRef.current.scale.setScalar(scale);
    }

    if (meshRef.current && isFull) {
      const t = clock.getElapsedTime();
      const pulse = dormant
        ? 1
        : 1 + Math.sin(t * 1.4 + planet.id * 0.35) * 0.04 * planet.activity;
      meshRef.current.scale.setScalar(scale * pulse);
    }
  });

  return (
    <group position={planet.position}>
      {!dormant && (
        <mesh
          ref={atmoRef}
          geometry={ATMO_GEO}
          material={atmoMat}
          scale={atmoScale}
          raycast={() => null}
        />
      )}

      <mesh ref={meshRef} scale={scale} raycast={() => null}>
        <sphereGeometry
          args={[1, GALAXY_GEOMETRY.planetActive, GALAXY_GEOMETRY.planetActive]}
        />
        <meshStandardMaterial
          map={marbleTex}
          color={dormant ? DORMANT_COLOR : planetColor}
          emissive={dormant ? DORMANT_EMISSIVE : planetColor}
          emissiveIntensity={dormant ? 0.04 : 0.25 + planet.activity * 0.35}
          roughness={dormant ? 0.72 : 0.42}
          metalness={dormant ? 0.02 : 0.12}
          toneMapped={false}
        />
      </mesh>

      <PlanetSatellites planet={planet} parentScale={scale} />
      <AsteroidBelt planet={planet} parentScale={scale} />

      <mesh
        ref={markRingRef}
        visible={false}
        rotation={[Math.PI / 2, 0, 0]}
        raycast={() => null}
        geometry={MARK_RING_GEO}
      >
        <meshBasicMaterial
          color={MARK_COLOR}
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {dormant && sleepTex && (
        <sprite ref={sleepRef} raycast={() => null}>
          <spriteMaterial
            map={sleepTex}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      )}

      {hasActivityHalo && !dormant && (
        <mesh
          ref={activityHaloRef}
          rotation={[Math.PI / 2.4, 0.35, 0.15]}
          scale={scale}
          raycast={() => null}
        >
          <torusGeometry args={[1.5, 0.045, 8, 32]} />
          <meshBasicMaterial
            color={planetColor}
            transparent
            opacity={0.6}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {hasOrbitRing && !dormant && (
        <mesh ref={ringRef} rotation={ringTilt} scale={scale} raycast={() => null}>
          <torusGeometry args={[1.75, 0.07, 6, GALAXY_GEOMETRY.torusSegments]} />
          <meshBasicMaterial
            color={isCollisionRing ? COLLISION_COLOR : planetColor}
            transparent
            opacity={isCollisionRing ? 0.55 : 0.3}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

interface PlanetNodesProps {
  planets: StarChainPlanet[];
  ringIds: Set<number>;
  activityHaloIds: Set<number>;
  collisionRingIds: Set<number>;
  starMarkedIds: Set<number>;
  onHover: (planet: StarChainPlanet | null, screen?: { x: number; y: number }) => void;
  onSelect: (planet: StarChainPlanet) => void;
}

export default function PlanetNodes({
  planets,
  ringIds,
  activityHaloIds,
  collisionRingIds,
  starMarkedIds,
  onHover,
  onSelect,
}: PlanetNodesProps) {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const { camera } = useThree();
  const frameRef = useRef(0);
  const [detailIds, setDetailIds] = useState<Set<number>>(() => new Set());

  const count = planets.length;
  const sharedMarble = useMemo(() => createMarbleTexture(42, GALAXY_TEXTURE.marble), []);

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: sharedMarble,
        roughness: 0.42,
        metalness: 0.12,
        toneMapped: false,
      }),
    [sharedMarble],
  );

  useEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      mesh.setColorAt(i, activityToColor(planets[i].activity, new THREE.Color()));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, planets]);

  useEffect(() => {
    return () => {
      sharedMarble.dispose();
      material.dispose();
    };
  }, [sharedMarble, material]);

  useFrame(({ clock }) => {
    const mesh = instRef.current;
    if (!mesh) return;

    const t = clock.getElapsedTime();
    frameRef.current += 1;

    for (let i = 0; i < count; i++) {
      const planet = planets[i];
      const dist = camera.position.distanceTo(planet.position);
      const tier = getPlanetLodTier(dist);
      const dormant = isPlanetDormant(planet);
      const base = planetScale(planet.activity);

      _dummy.position.copy(planet.position);

      if (tier === "hidden") {
        _dummy.scale.set(0, 0, 0);
      } else if (detailIds.has(planet.id) && tier === "full") {
        _dummy.scale.set(0, 0, 0);
      } else if (tier === "dot") {
        const dotScale = base * (dormant ? 0.55 : 0.75);
        _dummy.scale.setScalar(dotScale);
      } else {
        const pulse = dormant
          ? 1
          : 1 + Math.sin(t * 1.4 + planet.id * 0.35) * 0.04 * planet.activity;
        _dummy.scale.setScalar(base * pulse);
      }

      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      if (dormant) {
        mesh.setColorAt(i, DORMANT_COLOR);
      } else {
        activityToColor(planet.activity, _color);
        mesh.setColorAt(i, _color);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    if (frameRef.current % 15 !== 0) return;

    const mandatory = new Set<number>();
    for (const id of ringIds) mandatory.add(id);
    for (const id of activityHaloIds) mandatory.add(id);
    for (const id of collisionRingIds) mandatory.add(id);
    for (const id of starMarkedIds) mandatory.add(id);

    const candidates: { id: number; d: number }[] = [];
    for (const planet of planets) {
      const d = camera.position.distanceTo(planet.position);
      if (d > GALAXY_LOD_FULL) continue;
      if (
        mandatory.has(planet.id) ||
        planet.satellites.length > 0 ||
        planet.asteroidBelt ||
        isPlanetDormant(planet)
      ) {
        candidates.push({ id: planet.id, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);

    const next = new Set(mandatory);
    for (const c of candidates) {
      if (next.size >= GALAXY_DETAIL_PLANET_CAP) break;
      next.add(c.id);
    }

    if (!setsEqual(next, detailIds)) {
      setDetailIds(next);
    }
  });

  const pointerHandlers = {
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      const id = e.instanceId;
      if (id == null || id < 0 || id >= count) return;
      onHover(planets[id], { x: e.clientX, y: e.clientY });
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      onHover(null);
      document.body.style.cursor = "";
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      const id = e.instanceId;
      if (id == null || id < 0 || id >= count) return;
      onSelect(planets[id]);
    },
  };

  const detailPlanets = useMemo(
    () => planets.filter((p) => detailIds.has(p.id)),
    [planets, detailIds],
  );

  return (
    <group>
      <instancedMesh
        ref={instRef}
        args={[INSTANCE_GEO, material, count]}
        frustumCulled={false}
        {...pointerHandlers}
      />

      {detailPlanets.map((planet) => (
        <PlanetDetail
          key={`detail-${planet.id}`}
          planet={planet}
          hasOrbitRing={ringIds.has(planet.id)}
          hasActivityHalo={activityHaloIds.has(planet.id)}
          isCollisionRing={collisionRingIds.has(planet.id)}
          isStarMarked={starMarkedIds.has(planet.id)}
        />
      ))}
    </group>
  );
}
