"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrbitControls } from "@react-three/drei";
import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import type { BookPage } from "@/types/book";
import BookDeskShadow from "@/components/book/BookDeskShadow";
import { buildSpreads, type BookSpread } from "@/lib/book-spreads";
import {
  createPageTexture,
  createSpineTexture,
  pageTextureKey,
} from "@/lib/book-textures";
import { playFlipSound, unlockFlipAudio } from "@/lib/flip-sound";
import { normalizeTheme, type ThemeType } from "@/lib/themes";
import { getBookThemeColors } from "@/lib/book-theme-colors";
import BookRibbon from "@/components/book/BookRibbon";
import CurvedFlipPlane from "@/components/book/CurvedFlipPage";

export const PAGE_W = 1.42;
export const PAGE_H = 1.92;
export const SPINE_W = 0.1;
export const PAGE_DEPTH = 0.018;

interface BookThreeModelProps {
  pages: BookPage[];
  theme: string;
  spineTitle: string;
  goldFoilEnabled: boolean;
  soundEnabled: boolean;
  enableOrbit: boolean;
  enableGestures: boolean;
  shadowsEnabled: boolean;
  bookScale: number;
  hoverTilt: { x: number; y: number };
  spreadIndex: number;
  onSpreadChange: (index: number) => void;
  onFlipStart?: (manual: boolean) => void;
  onFlipEnd?: () => void;
  flipNextRef: React.MutableRefObject<(() => void) | null>;
  flipPrevRef: React.MutableRefObject<(() => void) | null>;
  autoFlipNextRef: React.MutableRefObject<(() => void) | null>;
  rewindToStartRef: React.MutableRefObject<(() => void) | null>;
  goToSpreadRef: React.MutableRefObject<
    ((index: number, animate?: boolean) => void) | null
  >;
  isFlippingRef: React.MutableRefObject<boolean>;
}

function PageMesh({
  texture,
  position,
  rotationY = 0,
  castShadow = true,
  shadowsEnabled = true,
  unlit = false,
}: {
  texture: THREE.Texture | null;
  position: [number, number, number];
  rotationY?: number;
  castShadow?: boolean;
  shadowsEnabled?: boolean;
  unlit?: boolean;
}) {
  if (unlit) {
    return (
      <group position={position} rotation={[0, rotationY, 0]}>
        <mesh position={[0.03, -0.04, -0.006]}>
          <planeGeometry args={[PAGE_W, PAGE_H]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.22} />
        </mesh>
        <mesh position={[0, 0, -0.004]}>
          <planeGeometry args={[PAGE_W, PAGE_H]} />
          <meshBasicMaterial color="#ebe4d6" />
        </mesh>
        <mesh>
          <planeGeometry args={[PAGE_W, PAGE_H]} />
          <meshBasicMaterial
            map={texture ?? undefined}
            color={texture ? "#ffffff" : "#f3ece0"}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[PAGE_W / 2, 0, -0.002]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.012, PAGE_H]} />
          <meshBasicMaterial color="#d8ccb8" />
        </mesh>
      </group>
    );
  }

  return (
    <mesh
      position={position}
      rotation={[0, rotationY, 0]}
      castShadow={shadowsEnabled && castShadow}
      receiveShadow={shadowsEnabled}
    >
      <boxGeometry args={[PAGE_W, PAGE_H, PAGE_DEPTH]} />
      <meshStandardMaterial
        map={texture ?? undefined}
        color={texture ? "#ffffff" : "#1a1428"}
        roughness={0.72}
        metalness={0.08}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export default function BookThreeModel({
  pages,
  theme,
  spineTitle,
  goldFoilEnabled,
  soundEnabled,
  enableOrbit,
  enableGestures,
  shadowsEnabled,
  bookScale,
  hoverTilt,
  spreadIndex,
  onSpreadChange,
  onFlipStart,
  onFlipEnd,
  flipNextRef,
  flipPrevRef,
  autoFlipNextRef,
  rewindToStartRef,
  goToSpreadRef,
  isFlippingRef,
}: BookThreeModelProps) {
  const themeType = normalizeTheme(theme) as ThemeType;
  const spreads = useMemo(() => buildSpreads(pages), [pages]);
  const spread = spreads[spreadIndex] ?? { left: null, right: null };

  const bookGroupRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);
  const isFlippingLocal = useRef(false);
  const spreadIndexRef = useRef(spreadIndex);
  const rewindingRef = useRef(false);
  const goToTargetRef = useRef<number | null>(null);
  const textureCache = useRef<Map<string, THREE.Texture>>(new Map());
  const lastManualFlipAt = useRef(0);

  const FLIP_DURATION_SLOW = 0.72;
  const FLIP_DURATION_FAST = 0.44;
  const FLIP_DURATION_AUTO = 0.52;

  const [leftTex, setLeftTex] = useState<THREE.Texture | null>(null);
  const [rightTex, setRightTex] = useState<THREE.Texture | null>(null);
  const [bookHovered, setBookHovered] = useState(false);

  const themeColors = getBookThemeColors(themeType);

  const spineTex = useMemo(() => createSpineTexture(spineTitle), [spineTitle]);

  useEffect(() => () => spineTex.dispose(), [spineTex]);

  useEffect(() => {
    spreadIndexRef.current = spreadIndex;
  }, [spreadIndex]);

  const loadTex = useCallback(
    async (page: BookPage | null) => {
      const key = pageTextureKey(page, themeType, goldFoilEnabled);
      const cached = textureCache.current.get(key);
      if (cached) return cached;
      const tex = await createPageTexture(page, themeType, goldFoilEnabled);
      textureCache.current.set(key, tex);
      return tex;
    },
    [themeType, goldFoilEnabled],
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadTex(spread.left), loadTex(spread.right)]).then(([l, r]) => {
      if (!cancelled) {
        setLeftTex(l);
        setRightTex(r);
        invalidate();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [spread.left, spread.right, loadTex]);

  useEffect(() => {
    if (leftTex || rightTex) invalidate();
  }, [leftTex, rightTex]);

  const prefetchSpread = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= spreads.length) return;
      const s = spreads[idx];
      if (!s) return;
      void loadTex(s.left);
      void loadTex(s.right);
    },
    [spreads, loadTex],
  );

  useEffect(() => {
    prefetchSpread(spreadIndex);
    prefetchSpread(spreadIndex + 1);
    prefetchSpread(spreadIndex + 2);
    if (spreadIndex > 0) prefetchSpread(spreadIndex - 1);
  }, [spreadIndex, prefetchSpread]);

  const flipTo = useCallback(
    (direction: "next" | "prev", options?: { manual?: boolean; chain?: boolean }) => {
      const pivot = rightPivotRef.current;
      if (!pivot || isFlippingLocal.current) return;

      const manual = options?.manual ?? false;
      const current = spreadIndexRef.current;
      const nextIdx = direction === "next" ? current + 1 : current - 1;
      if (nextIdx < 0 || nextIdx >= spreads.length) return;

      let flipDuration = manual ? FLIP_DURATION_SLOW : FLIP_DURATION_AUTO;
      if (manual) {
        const now = performance.now();
        const sinceLast = now - lastManualFlipAt.current;
        lastManualFlipAt.current = now;
        if (sinceLast > 0 && sinceLast < 900) {
          flipDuration = FLIP_DURATION_FAST;
        }
      }

      isFlippingLocal.current = true;
      isFlippingRef.current = true;
      onFlipStart?.(manual);
      if (soundEnabled && manual) playFlipSound({ duration: flipDuration });
      prefetchSpread(nextIdx);

      if (direction === "prev") {
        pivot.rotation.y = Math.PI;
        onSpreadChange(nextIdx);
        spreadIndexRef.current = nextIdx;
      }

      const targetRot = direction === "next" ? -Math.PI : 0;
      const startRot = direction === "prev" ? Math.PI : 0;

      gsap.fromTo(
        pivot.rotation,
        { y: startRot },
        {
          y: targetRot,
          duration: flipDuration,
          ease: "power2.inOut",
          onUpdate: () => invalidate(),
          onComplete: () => {
            invalidate();
            pivot.rotation.y = 0;
            if (direction === "next") {
              onSpreadChange(nextIdx);
              spreadIndexRef.current = nextIdx;
            }
            isFlippingLocal.current = false;
            isFlippingRef.current = false;
            onFlipEnd?.();

            const idx = spreadIndexRef.current;
            if (rewindingRef.current && idx > 0) {
              flipTo("prev", { manual: false, chain: true });
              return;
            }
            if (rewindingRef.current) rewindingRef.current = false;

            const target = goToTargetRef.current;
            if (target !== null && idx !== target) {
              if (idx < target) flipTo("next", { manual: false, chain: true });
              else flipTo("prev", { manual: false, chain: true });
              return;
            }
            goToTargetRef.current = null;
          },
        },
      );
    },
    [
      spreads.length,
      onSpreadChange,
      onFlipStart,
      onFlipEnd,
      soundEnabled,
      prefetchSpread,
      isFlippingRef,
    ],
  );

  useEffect(() => {
    flipNextRef.current = () => flipTo("next", { manual: true });
    flipPrevRef.current = () => flipTo("prev", { manual: true });
    autoFlipNextRef.current = () => flipTo("next", { manual: false });
    rewindToStartRef.current = () => {
      if (spreadIndexRef.current <= 0) return;
      rewindingRef.current = true;
      flipTo("prev", { manual: false, chain: true });
    };
    goToSpreadRef.current = (target: number, animate = false) => {
      const idx = spreadIndexRef.current;
      if (target === idx) return;
      if (!animate) {
        goToTargetRef.current = null;
        rewindingRef.current = false;
        onSpreadChange(target);
        spreadIndexRef.current = target;
        return;
      }
      goToTargetRef.current = target;
      if (idx < target) flipTo("next", { manual: true, chain: true });
      else flipTo("prev", { manual: true, chain: true });
    };
  }, [
    flipTo,
    flipNextRef,
    flipPrevRef,
    autoFlipNextRef,
    rewindToStartRef,
    goToSpreadRef,
    onSpreadChange,
  ]);

  const hitWidth = enableGestures ? PAGE_W * 0.48 : PAGE_W * 0.25;
  const unlit = !shadowsEnabled;

  const leftX = -(SPINE_W / 2 + PAGE_W / 2);
  const rightPivotX = SPINE_W / 2;

  return (
    <>
      {enableOrbit && (
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 2.8}
          maxPolarAngle={Math.PI / 1.85}
          minAzimuthAngle={-0.35}
          maxAzimuthAngle={0.35}
          target={[0, 0, 0]}
        />
      )}

      {!shadowsEnabled && (
        <>
          <mesh position={[0, 0.1, -1.4]}>
            <planeGeometry args={[5.2, 3.6]} />
            <meshBasicMaterial color="#8b5cf6" transparent opacity={0.07} />
          </mesh>
          <mesh position={[0, -0.15, -0.8]}>
            <planeGeometry args={[4.2, 2.8]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.04} />
          </mesh>
        </>
      )}

      <ambientLight intensity={shadowsEnabled ? 0.38 : 0.85} color="#fff8f0" />
      <directionalLight
        position={[-4, 6, 5]}
        intensity={shadowsEnabled ? 1.35 : 0.55}
        color="#ffecd2"
        castShadow={shadowsEnabled}
        shadow-mapSize={shadowsEnabled ? [512, 512] : undefined}
      />
      <directionalLight
        position={[5, 3, 3]}
        intensity={shadowsEnabled ? 0.45 : 0.25}
        color="#c4d4ff"
      />
      {!shadowsEnabled && (
        <directionalLight position={[0, 2, 6]} intensity={0.35} color="#ffffff" />
      )}
      {shadowsEnabled && (
        <pointLight position={[0, 2, 4]} intensity={0.25} color="#a78bfa" />
      )}

      <group
        ref={bookGroupRef}
        rotation={[hoverTilt.x, hoverTilt.y, 0]}
        scale={bookScale}
        onPointerEnter={() => setBookHovered(true)}
        onPointerLeave={() => setBookHovered(false)}
      >
        <group position={[0, 0, 0]}>
          {shadowsEnabled && (
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, -PAGE_H / 2 - 0.08, 0]}
              receiveShadow
            >
              <planeGeometry args={[10, 10]} />
              <meshStandardMaterial
                color={themeColors.deskTint}
                roughness={0.95}
                metalness={0}
              />
            </mesh>
          )}

          <BookDeskShadow
            rightPivotRef={rightPivotRef}
            bookGroupRef={bookGroupRef}
            themeColors={themeColors}
          />

          <group>
            <mesh
              position={[0, 0, -PAGE_DEPTH / 2]}
              castShadow={shadowsEnabled}
              receiveShadow={shadowsEnabled}
            >
              <boxGeometry args={[SPINE_W, PAGE_H, PAGE_DEPTH * 2.2]} />
              <meshBasicMaterial map={spineTex} toneMapped={false} />
            </mesh>

            <mesh position={[0, 0, PAGE_DEPTH * 0.3]}>
              <boxGeometry args={[SPINE_W * 0.6, PAGE_H * 0.98, 0.002]} />
              <meshBasicMaterial color="#000000" transparent opacity={0.35} />
            </mesh>

            <BookRibbon colors={themeColors} hovered={bookHovered} />

            <PageMesh
              texture={leftTex}
              position={[leftX, 0, 0]}
              shadowsEnabled={shadowsEnabled}
              unlit={unlit}
            />

            <group ref={rightPivotRef} position={[rightPivotX, 0, 0]}>
              <CurvedFlipPlane
                texture={rightTex}
                position={[PAGE_W / 2, 0, 0.002]}
                pivotRef={rightPivotRef}
              />
            </group>

            {spreadIndex < spreads.length - 1 && (
              <mesh
                position={[rightPivotX + PAGE_W * 0.5, 0, PAGE_DEPTH]}
                onClick={(e) => {
                  e.stopPropagation();
                  unlockFlipAudio();
                  flipTo("next", { manual: true });
                }}
              >
                <planeGeometry args={[hitWidth, PAGE_H * 0.9]} />
                <meshBasicMaterial transparent opacity={0} />
              </mesh>
            )}

            {spreadIndex > 0 && (
              <mesh
                position={[leftX, 0, PAGE_DEPTH]}
                onClick={(e) => {
                  e.stopPropagation();
                  unlockFlipAudio();
                  flipTo("prev", { manual: true });
                }}
              >
                <planeGeometry args={[hitWidth, PAGE_H * 0.9]} />
                <meshBasicMaterial transparent opacity={0} />
              </mesh>
            )}
          </group>
        </group>
      </group>
    </>
  );
}

export { buildSpreads, type BookSpread };
