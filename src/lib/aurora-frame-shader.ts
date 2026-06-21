import * as THREE from "three";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uAspect;

  varying vec2 vUv;

  float wave(vec2 uv, float t, float freq, float speed) {
    return sin(uv.x * freq + t * speed) * 0.5 + 0.5;
  }

  void main() {
    vec2 uv = vUv;
    vec2 centered = (uv - 0.5) * vec2(uAspect, 1.0);
    float dist = length(centered);

    // Ring mask: aurora lives in the border band
    float inner = smoothstep(0.38, 0.42, dist);
    float outer = 1.0 - smoothstep(0.48, 0.52, dist);
    float ring = inner * outer;

    float t = uTime * 0.35;
    float w1 = wave(uv, t, 6.0, 1.2);
    float w2 = wave(uv + vec2(0.3, 0.1), t * 1.1, 9.0, -0.9);
    float w3 = wave(uv * vec2(1.4, 0.8), t * 0.7, 4.5, 1.5);
    float aurora = (w1 * 0.45 + w2 * 0.35 + w3 * 0.2);

    vec3 col = mix(uColorA, uColorB, aurora);
    float shimmer = sin(dist * 18.0 - t * 2.5) * 0.08 + 0.92;
    col *= shimmer;

    float alpha = ring * (0.55 + aurora * 0.45);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createAuroraFrameMaterial(
  colorA: THREE.Color,
  colorB: THREE.Color,
  aspect = 1,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: colorA.clone() },
      uColorB: { value: colorB.clone() },
      uAspect: { value: aspect },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
