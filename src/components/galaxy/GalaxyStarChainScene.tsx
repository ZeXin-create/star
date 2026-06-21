"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import gsap from "gsap";
import * as THREE from "three";
import {
  activityToColor,
  CAMERA_FLY_DURATION_S,
  GALAXY_LOD_HOVER,
  getHighActivityPlanetIds,
  isPlanetDormant,
  type StarChainLink,
  type StarChainPlanet,
} from "@/lib/galaxy-star-chain-mock";
import type { ScreenPoint } from "@/lib/galaxy-lasso";
import { createGlowTexture } from "@/lib/galaxy-textures";
import {
  useGalaxyComputeWorker,
  toVector3Crossings,
} from "@/hooks/useGalaxyComputeWorker";
import PlanetNodes from "@/components/galaxy/PlanetNodes";
import GravityLines from "@/components/galaxy/GravityLines";
import MilkyWayBackground from "@/components/galaxy/MilkyWayBackground";
import GalacticHalo from "@/components/galaxy/GalacticHalo";
import GalacticDisk from "@/components/galaxy/GalacticDisk";
import DustLanes from "@/components/galaxy/DustLanes";
import GlobularClusters from "@/components/galaxy/GlobularClusters";
import TidalStreams from "@/components/galaxy/TidalStreams";
import StarNurseries from "@/components/galaxy/StarNurseries";
import NameHaloRing, { type NameHaloPhase } from "@/components/galaxy/NameHaloRing";
import GalaxySpiralArms from "@/components/galaxy/GalaxySpiralArms";
import OrbitCrossingWarnings from "@/components/galaxy/OrbitCrossingWarnings";
import StarLinksWithParticles from "@/components/galaxy/StarLinksWithParticles";
import LassoSelectionBridge from "@/components/galaxy/LassoSelectionBridge";
import GalaxyAdaptiveDpr from "@/components/galaxy/GalaxyAdaptiveDpr";
import GalaxyExpFog from "@/components/galaxy/GalaxyExpFog";
import GalaxyCoreGlow from "@/components/galaxy/GalaxyCoreGlow";
import PlanetRimGlow from "@/components/galaxy/PlanetRimGlow";
import GalaxyPostProcessing from "@/components/galaxy/GalaxyPostProcessing";
import PlanetSpeechBubble from "@/components/galaxy/PlanetSpeechBubble";
import MosaicNebula from "@/components/galaxy/MosaicNebula";
import BinaryStarSystems from "@/components/galaxy/BinaryStarSystems";
import MeteorShower, {
  type HaloBoostRef,
  type WishMeteorQueueRef,
} from "@/components/galaxy/MeteorShower";
import FloatingDiaryTexts from "@/components/galaxy/FloatingDiaryTexts";
import WishMeteorBridge from "@/components/galaxy/WishMeteorBridge";
import CameraCoordinateBridge from "@/components/galaxy/CameraCoordinateBridge";
import type { GalaxyDiaryEntry } from "@/lib/galaxy-diary-storage";
import type { GalaxyEquatorialCoords } from "@/lib/galaxy-coordinates";
import type { GalaxyWishTrail } from "@/lib/galaxy-wish-api";
import StarTrailGraffiti from "@/components/galaxy/StarTrailGraffiti";
import StarTrailDrawBridge from "@/components/galaxy/StarTrailDrawBridge";
import type { GraffitiTrail } from "@/hooks/useGalaxyGraffiti";

const AUTO_ROTATE_RESUME_MS = 5000;

interface PlanetHalosProps {
  planets: StarChainPlanet[];
  haloBoosts: HaloBoostRef;
}

function PlanetHalos({ planets, haloBoosts }: PlanetHalosProps) {
  const groupRef = useRef<THREE.Group>(null);
  const glowTex = useMemo(() => createGlowTexture(), []);

  const sprites = useMemo(() => {
    return planets
      .filter((p) => !isPlanetDormant(p))
      .map((p, i) => {
        const baseOpacity = 0.28 + p.activity * 0.52;
        const mat = new THREE.SpriteMaterial({
          map: glowTex,
          color: activityToColor(p.activity),
          transparent: true,
          opacity: baseOpacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(p.position);
        const s = 1.4 + p.activity * 2.2;
        sprite.scale.set(s, s, 1);
        sprite.userData.planetId = p.id;
        sprite.userData.baseScale = s;
        sprite.userData.baseOpacity = baseOpacity;
        sprite.userData.breathSpeed = 0.8 + (i % 7) * 0.22 + p.activity * 0.5;
        return sprite;
      });
  }, [planets, glowTex]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    sprites.forEach((s) => group.add(s));
    return () => {
      sprites.forEach((s) => {
        group.remove(s);
        s.material.dispose();
      });
    };
  }, [sprites]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const now = performance.now();
    sprites.forEach((sprite) => {
      const planetId = sprite.userData.planetId as number;
      const planet = planets.find((p) => p.id === planetId);
      if (planet) sprite.position.copy(planet.position);

      const boostUntil = haloBoosts.current.get(planetId) ?? 0;
      const boost = now < boostUntil ? 1.5 : 1;

      const base = sprite.userData.baseScale as number;
      const baseOpacity = sprite.userData.baseOpacity as number;
      const speed = sprite.userData.breathSpeed as number;
      const breath = 1 + Math.sin(t * speed) * 0.4;
      const clamped = Math.max(0.6, Math.min(1.4, breath));
      sprite.scale.set(base * clamped * boost, base * clamped * boost, 1);
      (sprite.material as THREE.SpriteMaterial).opacity = baseOpacity * clamped * boost;
    });
  });

  return <group ref={groupRef} />;
}

function SceneLights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <pointLight
        position={[20, 16, 12]}
        intensity={1.1}
        color="#c4b5fd"
        castShadow={false}
      />
      <pointLight
        position={[-18, -10, -8]}
        intensity={0.65}
        color="#60a5fa"
        castShadow={false}
      />
    </>
  );
}

function HoverRing({ planet }: { planet: StarChainPlanet | null }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();

  useFrame(({ clock }) => {
    if (!ringRef.current || !planet) return;
    const dist = camera.position.distanceTo(planet.position);
    ringRef.current.visible = dist <= GALAXY_LOD_HOVER;
    ringRef.current.position.copy(planet.position);
    ringRef.current.rotation.z = clock.getElapsedTime() * 0.8;
    const s = 0.55 + planet.activity * 0.35;
    ringRef.current.scale.setScalar(s);
  });

  if (!planet) return null;

  return (
    <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
      <ringGeometry args={[1.05, 1.25, 32]} />
      <meshBasicMaterial
        color={activityToColor(planet.activity, new THREE.Color())}
        transparent
        opacity={0.75}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

interface CameraRigProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  flyTarget: StarChainPlanet | null;
  cardOpen: boolean;
  lassoActive: boolean;
  wishDragActive: boolean;
  onInteraction: () => void;
  onFlyComplete?: () => void;
}

function CameraRig({
  controlsRef,
  flyTarget,
  cardOpen,
  lassoActive,
  wishDragActive,
  onInteraction,
  onFlyComplete,
}: CameraRigProps) {
  const { camera } = useThree();
  const pauseUntilRef = useRef(0);
  const tweensRef = useRef<gsap.core.Tween[]>([]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.enabled = !lassoActive && !wishDragActive;
  }, [controlsRef, lassoActive, wishDragActive]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const onStart = () => {
      onInteraction();
      pauseUntilRef.current = performance.now() + AUTO_ROTATE_RESUME_MS;
      controls.autoRotate = false;
    };

    controls.addEventListener("start", onStart);
    return () => controls.removeEventListener("start", onStart);
  }, [controlsRef, onInteraction]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!flyTarget || !controls) return;

    tweensRef.current.forEach((tw) => tw.kill());
    tweensRef.current = [];

    controls.autoRotate = false;
    pauseUntilRef.current = performance.now() + AUTO_ROTATE_RESUME_MS * 4;

    const offset = camera.position
      .clone()
      .sub(controls.target)
      .normalize()
      .multiplyScalar(4.8);
    const toPos = flyTarget.position.clone().add(offset);
    const toTarget = flyTarget.position.clone();

    const posTween = gsap.to(camera.position, {
      x: toPos.x,
      y: toPos.y,
      z: toPos.z,
      duration: CAMERA_FLY_DURATION_S,
      ease: "elastic.out(1, 0.45)",
    });

    const targetTween = gsap.to(controls.target, {
      x: toTarget.x,
      y: toTarget.y,
      z: toTarget.z,
      duration: CAMERA_FLY_DURATION_S,
      ease: "elastic.out(1, 0.45)",
      onUpdate: () => controls.update(),
      onComplete: () => onFlyComplete?.(),
    });

    tweensRef.current = [posTween, targetTween];

    return () => {
      tweensRef.current.forEach((tw) => tw.kill());
    };
  }, [flyTarget, camera, controlsRef, onFlyComplete]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (
      !cardOpen &&
      !lassoActive &&
      !wishDragActive &&
      performance.now() > pauseUntilRef.current
    ) {
      controls.autoRotate = true;
    }
  });

  return null;
}

export interface GalaxyStarChainSceneProps {
  planets: StarChainPlanet[];
  links: StarChainLink[];
  onHover: (planet: StarChainPlanet | null, screen?: { x: number; y: number }) => void;
  onSelect: (planet: StarChainPlanet) => void;
  hovered: StarChainPlanet | null;
  selected: StarChainPlanet | null;
  cardOpen: boolean;
  onInteraction: () => void;
  starMarkedIds: Set<number>;
  lassoPath: ScreenPoint[] | null;
  lassoActive: boolean;
  canvasSize: { width: number; height: number };
  onLassoResolved: (planets: StarChainPlanet[]) => void;
  enableDof: boolean;
  diaryEntries: GalaxyDiaryEntry[];
  onCoordsUpdate?: (coords: GalaxyEquatorialCoords) => void;
  graffitiTrails?: GraffitiTrail[];
  graffitiDrawActive?: boolean;
  onGraffitiStroke?: (points: { x: number; y: number; z: number }[]) => void;
  wishDragActive: boolean;
  pendingWishScreen: { start: ScreenPoint; end: ScreenPoint } | null;
  wishQueueRef: WishMeteorQueueRef;
  onWishTrailResolved: (trail: GalaxyWishTrail) => void;
}

export default function GalaxyStarChainScene({
  planets,
  links,
  onHover,
  onSelect,
  hovered,
  selected,
  cardOpen,
  onInteraction,
  starMarkedIds,
  lassoPath,
  lassoActive,
  canvasSize,
  onLassoResolved,
  enableDof,
  diaryEntries,
  onCoordsUpdate,
  graffitiTrails = [],
  graffitiDrawActive = false,
  onGraffitiStroke,
  wishDragActive,
  pendingWishScreen,
  wishQueueRef,
  onWishTrailResolved,
}: GalaxyStarChainSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const haloBoosts = useRef<Map<number, number>>(new Map());
  const ringIds = useMemo(() => getHighActivityPlanetIds(planets, 0.2), [planets]);
  const activityHaloIds = useMemo(
    () => getHighActivityPlanetIds(planets, 0.1),
    [planets],
  );
  const { gravityPairs, orbitCrossings, collisionIds } = useGalaxyComputeWorker(
    planets,
    ringIds,
  );
  const crossingViews = useMemo(
    () => toVector3Crossings(orbitCrossings),
    [orbitCrossings],
  );
  const [haloPhase, setHaloPhase] = useState<NameHaloPhase>("off");
  const [speechVisible, setSpeechVisible] = useState(false);

  useEffect(() => {
    if (!selected) {
      setHaloPhase("off");
      setSpeechVisible(false);
      return;
    }
    setHaloPhase("ring");
    setSpeechVisible(false);
  }, [selected]);

  const handleFlyComplete = useCallback(() => {
    setHaloPhase((prev) => (prev === "ring" ? "burst" : prev));
    setSpeechVisible(true);
  }, []);

  const handleBurstComplete = useCallback(() => {
    setHaloPhase("off");
  }, []);

  return (
    <>
      <GalaxyExpFog />
      <GalaxyAdaptiveDpr />
      <MilkyWayBackground />
      <GalacticHalo />
      <TidalStreams />
      <StarNurseries />
      <GalacticDisk>
        <DustLanes />
      </GalacticDisk>
      <GlobularClusters />
      <SceneLights />
      <GalaxyCoreGlow />
      <GalaxySpiralArms />
      <BinaryStarSystems planets={planets} />
      <GravityLines planets={planets} pairs={gravityPairs} />
      <StarLinksWithParticles planets={planets} links={links} />
      <MeteorShower
        planets={planets}
        haloBoosts={haloBoosts}
        wishQueueRef={wishQueueRef}
      />
      <PlanetHalos planets={planets} haloBoosts={haloBoosts} />
      <PlanetRimGlow planets={planets} haloBoosts={haloBoosts} />
      <FloatingDiaryTexts entries={diaryEntries} />
      <WishMeteorBridge
        screenTrail={pendingWishScreen}
        canvasSize={canvasSize}
        wishQueueRef={wishQueueRef}
        onTrailResolved={onWishTrailResolved}
      />
      <StarTrailGraffiti trails={graffitiTrails} />
      {onGraffitiStroke && (
        <StarTrailDrawBridge
          active={graffitiDrawActive}
          onStrokeComplete={onGraffitiStroke}
        />
      )}
      <OrbitCrossingWarnings crossings={crossingViews} />
      <PlanetNodes
        planets={planets}
        ringIds={ringIds}
        activityHaloIds={activityHaloIds}
        collisionRingIds={collisionIds}
        starMarkedIds={starMarkedIds}
        onHover={onHover}
        onSelect={onSelect}
      />
      <NameHaloRing
        planet={selected}
        phase={haloPhase}
        onBurstComplete={handleBurstComplete}
      />
      <MosaicNebula planet={selected} />
      <PlanetSpeechBubble
        planet={selected}
        visible={speechVisible}
        onHidden={() => setSpeechVisible(false)}
      />
      <HoverRing planet={hovered} />
      <LassoSelectionBridge
        planets={planets}
        lassoPath={lassoPath}
        canvasSize={canvasSize}
        onResolved={onLassoResolved}
      />
      <CameraRig
        controlsRef={controlsRef}
        flyTarget={selected}
        cardOpen={cardOpen}
        lassoActive={lassoActive}
        wishDragActive={wishDragActive}
        onInteraction={onInteraction}
        onFlyComplete={handleFlyComplete}
      />
      {onCoordsUpdate && <CameraCoordinateBridge onUpdate={onCoordsUpdate} />}
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={8}
        maxDistance={42}
        rotateSpeed={0.45}
        zoomSpeed={0.85}
        autoRotate
        autoRotateSpeed={0.5}
      />
      <GalaxyPostProcessing enableDof={enableDof} />
    </>
  );
}
