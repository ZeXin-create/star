"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import type { VoiceMessageItem } from "@/lib/api";

interface VoiceCassetteSceneProps {
  messages: VoiceMessageItem[];
  playingId: string | null;
  onPlay: (message: VoiceMessageItem) => void;
}

const ORBIT_RADIUS = 2.35;
const ORBIT_Y = 0.15;

function StardustRing({ active }: { active: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const count = 36;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 0.22 + (i % 3) * 0.015;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle * 2) * 0.04;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = clock.getElapsedTime() * (active ? 1.2 : 0.35);
    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = active ? 0.95 : 0.55;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color={active ? "#fbbf24" : "#c4b5fd"}
        size={0.035}
        transparent
        opacity={0.6}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function CassetteNode({
  message,
  index,
  total,
  playing,
  onPlay,
}: {
  message: VoiceMessageItem;
  index: number;
  total: number;
  playing: boolean;
  onPlay: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const baseAngle = message.orbit_angle + (index / Math.max(total, 1)) * 0.4;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const angle = baseAngle + t * 0.18;
    const bob = Math.sin(t * 1.6 + index) * 0.06;
    groupRef.current.position.set(
      Math.cos(angle) * ORBIT_RADIUS,
      ORBIT_Y + bob,
      Math.sin(angle) * ORBIT_RADIUS * 0.55,
    );
    groupRef.current.rotation.y = -angle + Math.PI / 2;
  });

  const noteColor = message.is_mine ? "#fde68a" : "#ddd6fe";
  const unplayed = !message.is_mine && !message.listened_at;

  return (
    <group ref={groupRef}>
      <StardustRing active={playing || unplayed} />
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onPlay();
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <boxGeometry args={[0.34, 0.22, 0.08]} />
        <meshStandardMaterial
          color="#1e1035"
          emissive={playing ? "#f59e0b" : "#7c3aed"}
          emissiveIntensity={playing ? 0.55 : unplayed ? 0.35 : 0.15}
          metalness={0.35}
          roughness={0.45}
          transparent
          opacity={0.92}
        />
      </mesh>
      <Text
        position={[0, 0, 0.05]}
        fontSize={0.12}
        color={noteColor}
        anchorX="center"
        anchorY="middle"
        raycast={() => null}
      >
        ♪
      </Text>
      {unplayed && (
        <mesh position={[0.12, 0.1, 0.05]} raycast={() => null}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshBasicMaterial color="#fb7185" toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

export default function VoiceCassetteScene({
  messages,
  playingId,
  onPlay,
}: VoiceCassetteSceneProps) {
  return (
    <Canvas
      className="pointer-events-auto !absolute inset-0"
      orthographic
      camera={{ position: [0, 2.8, 6], zoom: 95, near: 0.1, far: 50 }}
      gl={{ alpha: true, antialias: true }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
      eventPrefix="client"
    >
      <ambientLight intensity={0.85} />
      <pointLight position={[2, 3, 4]} intensity={1.1} color="#c4b5fd" />
      {messages.slice(0, 12).map((message, index) => (
        <CassetteNode
          key={message.id}
          message={message}
          index={index}
          total={messages.length}
          playing={playingId === message.id}
          onPlay={() => onPlay(message)}
        />
      ))}
    </Canvas>
  );
}
