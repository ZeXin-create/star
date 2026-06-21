"use client";

import "@/lib/three-clock-compat";
import { useCallback, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { ConstellationData, ConstellationStar } from "@/lib/constellation";
import { constellationStarColor } from "@/lib/constellation";
import { createGlowTexture } from "@/lib/galaxy-textures";

interface CoupleConstellationSceneProps {
  data: ConstellationData;
  selectedId: string | null;
  onSelect: (star: ConstellationStar | null) => void;
}

function ConstellationLines({
  data,
  selectedId,
}: {
  data: ConstellationData;
  selectedId: string | null;
}) {
  const positions = useMemo(() => {
    const pts: number[] = [];
    for (const [a, b] of data.edges) {
      const s1 = data.stars[a];
      const s2 = data.stars[b];
      if (!s1 || !s2) continue;
      pts.push(s1.x, s1.y, s1.z, s2.x, s2.y, s2.z);
    }
    return new Float32Array(pts);
  }, [data]);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);

  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial
        color="#c4b5fd"
        transparent
        opacity={selectedId ? 0.35 : 0.55}
        linewidth={1}
      />
    </lineSegments>
  );
}

function StarNode({
  star,
  selected,
  onSelect,
}: {
  star: ConstellationStar;
  selected: boolean;
  onSelect: (star: ConstellationStar) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Sprite>(null);
  const color = constellationStarColor(star.role);
  const scale = star.role === "heart" ? 0.12 : 0.08;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pulse = 1 + Math.sin(t * 2 + star.x * 3) * 0.08;
    if (meshRef.current) {
      meshRef.current.scale.setScalar(scale * pulse * (selected ? 1.35 : 1));
    }
    if (glowRef.current) {
      const gs = (star.role === "heart" ? 0.55 : 0.38) * pulse * (selected ? 1.4 : 1);
      glowRef.current.scale.set(gs, gs, 1);
      (glowRef.current.material as THREE.SpriteMaterial).opacity = selected ? 0.85 : 0.55;
    }
  });

  const glowTex = useMemo(() => createGlowTexture(), []);

  return (
    <group position={[star.x, star.y, star.z]}>
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(star);
        }}
      >
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <sprite ref={glowRef} scale={[0.4, 0.4, 1]}>
        <spriteMaterial
          map={glowTex}
          color={color}
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}

function SceneInner({ data, selectedId, onSelect }: CoupleConstellationSceneProps) {
  return (
    <>
      <ambientLight intensity={0.35} />
      <ConstellationLines data={data} selectedId={selectedId} />
      {data.stars.map((star) => (
        <StarNode
          key={star.id}
          star={star}
          selected={selectedId === star.id}
          onSelect={onSelect}
        />
      ))}
      <OrbitControls
        enablePan={false}
        minDistance={0.8}
        maxDistance={3.5}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </>
  );
}

export default function CoupleConstellationScene({
  data,
  className = "",
}: {
  data: ConstellationData;
  className?: string;
}) {
  const [selected, setSelected] = useState<ConstellationStar | null>(null);

  const handleSelect = useCallback((star: ConstellationStar | null) => {
    setSelected((prev) => (prev?.id === star?.id ? null : star));
  }, []);

  return (
    <div className={`relative ${className}`}>
      <Canvas
        camera={{ position: [0, 0.2, 2.2], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        className="!absolute inset-0"
        onPointerMissed={() => setSelected(null)}
      >
        <color attach="background" args={["#050010"]} />
        <SceneInner
          data={data}
          selectedId={selected?.id ?? null}
          onSelect={handleSelect}
        />
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050010] via-[#050010]/80 to-transparent px-4 pb-4 pt-16">
        {selected ? (
          <div className="pointer-events-auto mx-auto max-w-md text-center">
            <p className="text-xs tracking-wide text-accent/70">
              {selected.sign_label}
              {selected.sign ? ` · ${selected.label}` : ""}
            </p>
            <p className="type-body-sm mt-1 font-serif leading-relaxed text-fg">
              {selected.story}
            </p>
          </div>
        ) : (
          <p className="text-center text-xs text-fg-subtle">点击星点，阅读专属故事</p>
        )}
      </div>

      <div className="pointer-events-none absolute left-4 top-4">
        <p className="font-serif text-sm text-warm/90">{data.title}</p>
        {data.llm_enhanced && (
          <p className="mt-0.5 text-[10px] text-accent/50">AI 星语</p>
        )}
      </div>
    </div>
  );
}
