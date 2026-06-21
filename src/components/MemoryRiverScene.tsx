"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import "@/lib/three-clock-compat";
import { assetUrl, type PhotoItem } from "@/lib/api";
import { attachWebGLContextHandlers } from "@/lib/webgl-context";

interface MemoryRiverSceneProps {
  photos: PhotoItem[];
  className?: string;
}

function sortPhotosByTime(photos: PhotoItem[]): PhotoItem[] {
  return [...photos].sort((a, b) => {
    const ta = a.taken_at ? new Date(a.taken_at).getTime() : a.order_index;
    const tb = b.taken_at ? new Date(b.taken_at).getTime() : b.order_index;
    return ta - tb;
  });
}

function buildRiverPath(count: number): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = [];
  const segments = Math.max(count, 8);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = (t - 0.5) * 28;
    const y = Math.sin(t * Math.PI * 2.5) * 2.5 + Math.cos(t * Math.PI * 1.2) * 1.2;
    const z = -t * 18;
    points.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(points);
}

function PhotoBillboard({
  photo,
  position,
  index,
}: {
  photo: PhotoItem;
  position: THREE.Vector3;
  index: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    let tex: THREE.Texture | null = null;
    loader.load(
      assetUrl(photo.display_url),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        tex = t;
        setTexture(t);
      },
      undefined,
      () => setTexture(null),
    );
    return () => {
      tex?.dispose();
    };
  }, [photo.display_url]);

  useFrame(({ camera }) => {
    if (ref.current) {
      ref.current.lookAt(camera.position);
    }
  });

  const side = 1.4 + (index % 3) * 0.15;

  return (
    <group position={position}>
      <mesh ref={ref}>
        <planeGeometry args={[side, side]} />
        {texture ? (
          <meshBasicMaterial map={texture} transparent side={THREE.DoubleSide} />
        ) : (
          <meshBasicMaterial color="#312e81" transparent opacity={0.6} />
        )}
      </mesh>
      <mesh position={[0, 0, -0.05]}>
        <circleGeometry args={[side * 0.55, 24]} />
        <meshBasicMaterial color="#4c1d95" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

function RiverContent({ photos }: { photos: PhotoItem[] }) {
  const sorted = useMemo(() => sortPhotosByTime(photos), [photos]);
  const curve = useMemo(() => buildRiverPath(sorted.length), [sorted.length]);
  const { camera } = useThree();
  const progressRef = useRef(0);
  const dirRef = useRef(1);

  const photoPositions = useMemo(() => {
    return sorted.map((_, i) => {
      const t = sorted.length <= 1 ? 0.5 : i / (sorted.length - 1);
      const center = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
      const offset = (i % 2 === 0 ? 1 : -1) * 1.8;
      return center.clone().add(normal.multiplyScalar(offset));
    });
  }, [sorted, curve]);

  useFrame((_, delta) => {
    progressRef.current += delta * 0.018 * dirRef.current;
    if (progressRef.current >= 1) {
      progressRef.current = 1;
      dirRef.current = -1;
    } else if (progressRef.current <= 0) {
      progressRef.current = 0;
      dirRef.current = 1;
    }

    const t = progressRef.current;
    const pos = curve.getPointAt(t);
    const look = curve.getPointAt(Math.min(1, t + 0.02));
    camera.position.lerp(pos.clone().add(new THREE.Vector3(0, 1.5, 4)), 0.06);
    camera.lookAt(look);
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 6, 2]} intensity={0.8} color="#a78bfa" />
      <mesh>
        <tubeGeometry args={[curve, 128, 0.35, 8, false]} />
        <meshStandardMaterial
          color="#312e81"
          emissive="#581c87"
          emissiveIntensity={0.35}
          roughness={0.4}
          metalness={0.2}
          transparent
          opacity={0.85}
        />
      </mesh>
      {sorted.map((photo, i) => (
        <PhotoBillboard
          key={photo.id}
          photo={photo}
          position={photoPositions[i]}
          index={i}
        />
      ))}
      <StarBackdrop />
    </>
  );
}

function StarBackdrop() {
  const positions = useMemo(() => {
    const arr = new Float32Array(800 * 3);
    for (let i = 0; i < 800; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 60;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 30;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 40 - 10;
    }
    return arr;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color="#e9d5ff"
        transparent
        opacity={0.55}
        sizeAttenuation
      />
    </points>
  );
}

export default function MemoryRiverScene({
  photos,
  className = "",
}: MemoryRiverSceneProps) {
  if (photos.length === 0) return null;

  return (
    <div
      className={`relative h-[min(70vh,560px)] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#030014]/60 shadow-2xl ${className}`}
    >
      <Canvas
        camera={{ position: [0, 2, 8], fov: 55, near: 0.1, far: 200 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl, invalidate }) => {
          gl.setClearColor(0x030014, 1);
          attachWebGLContextHandlers(gl.domElement, invalidate);
        }}
        frameloop="always"
      >
        <RiverContent photos={photos} />
      </Canvas>
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-xs text-fg-subtle">
        记忆长河 — 按时间顺流而下 · 相机自动巡航
      </p>
    </div>
  );
}
