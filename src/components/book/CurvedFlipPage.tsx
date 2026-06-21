"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PAGE_W, PAGE_H } from "@/components/book/BookThreeModel";

const curlVertexShader = /* glsl */ `
  uniform float uCurl;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float t = uv.x;
    float arch = sin(t * 3.14159265) * uCurl * 0.18;
    pos.z += arch * (1.0 - t * 0.3);
    pos.y += arch * 0.04 * (t - 0.5);
    vShade = uCurl * (1.0 - t) * (0.38 + t * 0.12);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const curlFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(uColor, 1.0);
    float liftShadow = vShade * (1.0 + vShade * 0.6);
    gl_FragColor = vec4(tex.rgb * (1.0 - liftShadow), tex.a);
  }
`;

interface CurvedFlipPlaneProps {
  texture: THREE.Texture | null;
  position: [number, number, number];
  pivotRef: React.RefObject<THREE.Group | null>;
}

export default function CurvedFlipPlane({
  texture,
  position,
  pivotRef,
}: CurvedFlipPlaneProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uHasMap: { value: 0 },
      uColor: { value: new THREE.Color("#ffffff") },
      uCurl: { value: 0 },
    }),
    [],
  );

  useFrame(() => {
    if (!matRef.current || !pivotRef.current) return;
    const curl = Math.min(Math.abs(pivotRef.current.rotation.y) / Math.PI, 1);
    matRef.current.uniforms.uCurl.value = curl;
    matRef.current.uniforms.uMap.value = texture;
    matRef.current.uniforms.uHasMap.value = texture ? 1 : 0;
  });

  return (
    <mesh position={position} castShadow receiveShadow>
      <planeGeometry args={[PAGE_W, PAGE_H, 48, 10]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={curlVertexShader}
        fragmentShader={curlFragmentShader}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
