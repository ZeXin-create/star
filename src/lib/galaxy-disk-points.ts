import * as THREE from "three";

/** Points shader with per-vertex color and size (for variable-star pulsing). */
export function createGalacticDiskPointsMaterial(opacity = 0.85): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute vec3 color;
      varying vec3 vColor;

      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (280.0 / max(-mvPosition.z, 1.0));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;

      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float dist = dot(d, d);
        if (dist > 0.25) discard;
        float soft = 1.0 - smoothstep(0.12, 0.25, dist);
        gl_FragColor = vec4(vColor, uOpacity * soft);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

export interface VariableStarMeta {
  index: number;
  phase: number;
  period: number;
  baseSize: number;
}

export interface GalacticDiskParticleData {
  geometry: THREE.BufferGeometry;
  variableStars: VariableStarMeta[];
  sizes: Float32Array;
}

const DISK_COUNT = 2000;
const INNER_R = 60;
const OUTER_R = 100;
const VARIABLE_FRACTION = 0.05;

export function buildGalacticDiskParticles(): GalacticDiskParticleData {
  const positions = new Float32Array(DISK_COUNT * 3);
  const colors = new Float32Array(DISK_COUNT * 3);
  const sizes = new Float32Array(DISK_COUNT);
  const center = new THREE.Color().setHSL(50 / 360, 0.8, 0.6);
  const edge = new THREE.Color().setHSL(200 / 360, 0.7, 0.7);
  const tmp = new THREE.Color();

  for (let i = 0; i < DISK_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = INNER_R + Math.random() * (OUTER_R - INNER_R);
    const y = (Math.random() * 2 - 1) * 4;
    const i3 = i * 3;
    positions[i3] = Math.cos(angle) * r;
    positions[i3 + 1] = y;
    positions[i3 + 2] = Math.sin(angle) * r;

    const t = (r - INNER_R) / (OUTER_R - INNER_R);
    tmp.copy(center).lerp(edge, t);
    colors[i3] = tmp.r;
    colors[i3 + 1] = tmp.g;
    colors[i3 + 2] = tmp.b;
    sizes[i] = 0.55;
  }

  const variableCount = Math.floor(DISK_COUNT * VARIABLE_FRACTION);
  const indices = Array.from({ length: DISK_COUNT }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const variableStars: VariableStarMeta[] = [];
  for (let v = 0; v < variableCount; v++) {
    const index = indices[v];
    variableStars.push({
      index,
      phase: Math.random() * Math.PI * 2,
      period: 2 + Math.random() * 3,
      baseSize: 0.55,
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  return { geometry, variableStars, sizes };
}
