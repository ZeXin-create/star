import * as THREE from "three";

const atmosphereVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const atmosphereFragmentShader = /* glsl */ `
  uniform vec3 uBlue;
  uniform vec3 uGold;
  uniform vec3 uLightDir;
  uniform float uActivity;

  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewDir);
    vec3 l = normalize(uLightDir);

    float ndv = max(dot(n, v), 0.0);
    float fresnel = pow(1.0 - ndv, 3.2);
    vec3 rim = mix(uBlue, uGold, uActivity);

    // Back-lit gold limb — starlight refracting through the night-side atmosphere
    float sunDot = dot(n, l);
    float nightSide = smoothstep(0.42, -0.08, sunDot);
    float limb = pow(1.0 - abs(sunDot), 4.0);
    float refract = nightSide * limb * pow(1.0 - ndv, 2.2);
    vec3 goldLimb = uGold * refract * (0.18 + uActivity * 0.28);

    float alpha = fresnel * (0.35 + uActivity * 0.45) + refract * 0.42;
    gl_FragColor = vec4(rim + goldLimb, alpha);
  }
`;

export function createAtmosphereMaterial(
  activity: number,
  blue = new THREE.Color("#2563eb"),
  gold = new THREE.Color("#fbbf24"),
  lightDir = new THREE.Vector3(0.65, 0.52, 0.39),
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    uniforms: {
      uBlue: { value: blue.clone() },
      uGold: { value: gold.clone() },
      uLightDir: { value: lightDir.clone() },
      uActivity: { value: activity },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
  });
}
