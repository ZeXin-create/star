"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import "@/lib/three-clock-compat";
import { assetUrl, type PhotoItem } from "@/lib/api";
import { attachWebGLContextHandlers } from "@/lib/webgl-context";

interface AlbumMemoryPlanetProps {
  photos: PhotoItem[];
  className?: string;
}

function buildPhotoAtlas(
  photos: PhotoItem[],
): Promise<{ texture: THREE.CanvasTexture; count: number }> {
  const cols = Math.ceil(Math.sqrt(photos.length));
  const rows = Math.ceil(photos.length / cols);
  const cellSize = 256;
  const canvas = document.createElement("canvas");
  canvas.width = cols * cellSize;
  canvas.height = rows * cellSize;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0a0018";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const loadImage = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });

  return Promise.all(
    photos.map(async (photo, i) => {
      try {
        const img = await loadImage(assetUrl(photo.display_url));
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = col * cellSize;
        const y = row * cellSize;
        const scale = Math.max(cellSize / img.width, cellSize / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, cellSize, cellSize);
        ctx.clip();
        ctx.drawImage(img, x + (cellSize - w) / 2, y + (cellSize - h) / 2, w, h);
        ctx.restore();
      } catch {
        /* skip failed thumbnails */
      }
    }),
  ).then(() => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return { texture, count: photos.length };
  });
}

function MemorySphere({ texture }: { texture: THREE.Texture }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.08;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[2.2, 64, 64]} />
      <meshStandardMaterial map={texture} roughness={0.65} metalness={0.05} />
    </mesh>
  );
}

function Starfield() {
  const points = useMemo(() => {
    const count = 600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 8 + Math.random() * 12;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    return positions;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.04}
        color="#c4b5fd"
        transparent
        opacity={0.7}
        sizeAttenuation
      />
    </points>
  );
}

function SceneContent({ photos }: { photos: PhotoItem[] }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    let tex: THREE.Texture | null = null;
    buildPhotoAtlas(photos).then(({ texture: t }) => {
      if (cancelled) {
        t.dispose();
        return;
      }
      tex = t;
      setTexture(t);
    });
    return () => {
      cancelled = true;
      tex?.dispose();
    };
  }, [photos]);

  if (!texture) return null;

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 3, 5]} intensity={1.1} />
      <pointLight position={[-3, -2, 4]} intensity={0.4} color="#a78bfa" />
      <MemorySphere texture={texture} />
      <Starfield />
      <OrbitControls
        enablePan={false}
        minDistance={3.5}
        maxDistance={10}
        autoRotate
        autoRotateSpeed={0.4}
      />
    </>
  );
}

export default function AlbumMemoryPlanet({
  photos,
  className = "",
}: AlbumMemoryPlanetProps) {
  if (photos.length === 0) return null;

  return (
    <div
      className={`relative h-[min(70vh,560px)] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#030014]/60 shadow-2xl ${className}`}
    >
      <Canvas
        camera={{ position: [0, 0, 6], fov: 50 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl, invalidate: inv }) => {
          gl.setClearColor(0x030014, 1);
          attachWebGLContextHandlers(gl.domElement, inv);
        }}
        frameloop="always"
      >
        <SceneContent photos={photos} />
      </Canvas>
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-xs text-fg-subtle">
        拖动旋转 · {photos.length} 张记忆贴附于星球表面
      </p>
    </div>
  );
}
