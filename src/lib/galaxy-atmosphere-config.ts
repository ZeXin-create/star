import * as THREE from "three";

/** Galaxy scene atmosphere & post-processing defaults. */
export const GALAXY_FOG = {
  color: 0x030318,
  density: 0.003,
} as const;

export const GALAXY_CORE_GLOW = {
  position: [0, 0, -180] as [number, number, number],
  radius: 25,
  opacity: 0.15,
  color: "#ffb347",
} as const;

export const GALAXY_TONE_MAPPING = {
  mode: THREE.ACESFilmicToneMapping,
  exposure: 1.12,
} as const;

export const GALAXY_COLOR_GRADE = {
  brightness: 0.03,
  contrast: 0.14,
  saturation: 0.1,
  vignetteOffset: 0.32,
  vignetteDarkness: 0.42,
  warmTint: 0.04,
} as const;

export const GALAXY_DOF = {
  focusDistance: 0.018,
  focalLength: 0.024,
  bokehScale: 2.4,
  maxBlur: 0.006,
} as const;

/** Primary scene light — used for atmospheric back-lit gold limb. */
export const GALAXY_SUN_DIRECTION = Object.freeze(
  new THREE.Vector3(20, 16, 12).normalize(),
);

export const GALAXY_RIM_GLOW = {
  minOpacity: 0.12,
  maxOpacity: 0.62,
  nearDist: 6,
  farDist: 28,
  scaleMul: 1.22,
} as const;

export const GALAXY_DOF_STORAGE_KEY = "galaxy-enable-dof";

export function readDofPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(GALAXY_DOF_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeDofPreference(enabled: boolean): void {
  try {
    localStorage.setItem(GALAXY_DOF_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    /* ignore */
  }
}
