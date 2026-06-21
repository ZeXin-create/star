/** Galaxy scene LOD & performance tuning constants. */

export const GALAXY_LOD_FULL = 30;
export const GALAXY_LOD_DOT = 35;
export const GALAXY_LOD_HIDE = 50;
export const GALAXY_LOD_SATELLITE = 20;
export const GALAXY_LOD_ASTEROID = 20;
export const GALAXY_LOD_LINKS = 50;
export const GALAXY_LOD_HOVER = 30;
/** Hide large-scale galactic structures when camera is far from origin. */
export const GALAXY_LOD_BACKGROUND = 200;
/** Hide fine galactic detail layers (streams, nurseries) at greater distance. */
export const GALAXY_LOD_DETAIL = 150;

/** Full-detail planet distance (alias for GALAXY_LOD_FULL). */
export const GALAXY_LOD_DISTANCE = GALAXY_LOD_FULL;

export const GALAXY_GEOMETRY = {
  planetActive: 32,
  planetDormant: 16,
  atmosphere: 16,
  torusSegments: 24,
  /** Instanced planet mesh segment count (lower for 1000 instances). */
  planetInstance: 20,
} as const;

export const GALAXY_TEXTURE = {
  noise: 256,
  nebula: 256,
  spiral: 512,
  coreGlow: 256,
  marble: 128,
} as const;

export const GALAXY_SPIRAL_PARTICLES = 2000;

export const GALAXY_ADAPTIVE_DPR = {
  targetFps: 45,
  recoverFps: 58,
  minDpr: 0.75,
  maxDpr: 2,
  stepDown: 0.25,
  stepUp: 0.1,
  sampleSec: 1.5,
} as const;

/** Max nearby planets that receive full detail overlays (atmo, rings, etc.). */
export const GALAXY_DETAIL_PLANET_CAP = 36;

export type PlanetLodTier = "full" | "dot" | "hidden";

export function getPlanetLodTier(distance: number): PlanetLodTier {
  if (distance > GALAXY_LOD_HIDE) return "hidden";
  if (distance > GALAXY_LOD_FULL) return "dot";
  return "full";
}
