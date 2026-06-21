import * as THREE from "three";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

export interface OrbitRing3D {
  planetId: number;
  center: THREE.Vector3;
  radius: number;
  normal: THREE.Vector3;
}

export interface OrbitCrossing {
  planetA: number;
  planetB: number;
  point: THREE.Vector3;
}

const ORBIT_TORUS_RADIUS = 1.75;
const _euler = new THREE.Euler();
const _normal = new THREE.Vector3(0, 1, 0);

export function planetOrbitScale(activity: number): number {
  return 0.22 + activity * 0.28;
}

export function getPlanetOrbitRing(planet: StarChainPlanet): OrbitRing3D {
  const scale = planetOrbitScale(planet.activity);
  _euler.set(Math.PI / 3, planet.id * 0.17, Math.PI / 6);
  _normal.set(0, 1, 0).applyEuler(_euler).normalize();
  return {
    planetId: planet.id,
    center: planet.position,
    radius: ORBIT_TORUS_RADIUS * scale,
    normal: _normal.clone(),
  };
}

/** True when ring circles are close enough to intersect in 3D. */
export function orbitRingsCross(a: OrbitRing3D, b: OrbitRing3D): boolean {
  const d = a.center.distanceTo(b.center);
  if (d > a.radius + b.radius) return false;
  if (d < Math.abs(a.radius - b.radius) * 0.25) return false;

  const axis = b.center.clone().sub(a.center);
  if (axis.lengthSq() < 1e-6) return true;
  axis.normalize();

  const planeGap = Math.abs(a.normal.dot(b.normal));
  const coplanarish = planeGap > 0.55;
  const centerNearPlane =
    Math.abs(b.center.clone().sub(a.center).dot(a.normal)) < a.radius * 0.85;

  return coplanarish || centerNearPlane || d < (a.radius + b.radius) * 0.72;
}

export function orbitCrossingPoint(a: OrbitRing3D, b: OrbitRing3D): THREE.Vector3 {
  const d = a.center.distanceTo(b.center);
  const t = a.radius / (a.radius + b.radius);
  const mid = a.center.clone().lerp(b.center, t);
  const lift = a.normal
    .clone()
    .add(b.normal)
    .normalize()
    .multiplyScalar(0.15 * d);
  return mid.add(lift);
}

export function computeOrbitCrossings(
  planets: StarChainPlanet[],
  ringIds: Set<number>,
): OrbitCrossing[] {
  const rings = planets
    .filter((p) => ringIds.has(p.id))
    .map((p) => getPlanetOrbitRing(p));

  const crossings: OrbitCrossing[] = [];
  for (let i = 0; i < rings.length; i++) {
    for (let j = i + 1; j < rings.length; j++) {
      if (orbitRingsCross(rings[i], rings[j])) {
        crossings.push({
          planetA: rings[i].planetId,
          planetB: rings[j].planetId,
          point: orbitCrossingPoint(rings[i], rings[j]),
        });
      }
    }
  }
  return crossings;
}

export function crossingPlanetIds(crossings: OrbitCrossing[]): Set<number> {
  const ids = new Set<number>();
  crossings.forEach((c) => {
    ids.add(c.planetA);
    ids.add(c.planetB);
  });
  return ids;
}
