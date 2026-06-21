/** Worker-safe geometry helpers (no THREE dependency). */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlanetSnapshot {
  id: number;
  activity: number;
  position: Vec3;
  /** Present for planets with orbit rings (precomputed on main thread). */
  ringNormal?: Vec3;
}

export interface GravityPairResult {
  from: number;
  to: number;
  distance: number;
}

export interface OrbitCrossingResult {
  planetA: number;
  planetB: number;
  point: Vec3;
}

const ORBIT_TORUS_RADIUS = 1.75;

function dist(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function addVec(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scaleVec(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function normalizeVec(v: Vec3): Vec3 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function subVec(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function planetOrbitScale(activity: number): number {
  return 0.22 + activity * 0.28;
}

interface OrbitRing {
  planetId: number;
  center: Vec3;
  radius: number;
  normal: Vec3;
}

function ringNormalFromEuler(planetId: number): Vec3 {
  const x = Math.PI / 3;
  const y = planetId * 0.17;
  const z = Math.PI / 6;
  const cx = Math.cos(x);
  const sx = Math.sin(x);
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  return normalizeVec({
    x: cy * sz * sx + cx * cz * sy,
    y: cx * cy,
    z: cy * cz * sx - cx * sz * sy,
  });
}

function getOrbitRing(planet: PlanetSnapshot): OrbitRing | null {
  if (!planet.ringNormal) return null;
  const scale = planetOrbitScale(planet.activity);
  return {
    planetId: planet.id,
    center: planet.position,
    radius: ORBIT_TORUS_RADIUS * scale,
    normal: planet.ringNormal,
  };
}

function orbitRingsCross(a: OrbitRing, b: OrbitRing): boolean {
  const d = dist(a.center, b.center);
  if (d > a.radius + b.radius) return false;
  if (d < Math.abs(a.radius - b.radius) * 0.25) return false;

  const planeGap = Math.abs(dot(a.normal, b.normal));
  const coplanarish = planeGap > 0.55;
  const centerNearPlane =
    Math.abs(dot(subVec(b.center, a.center), a.normal)) < a.radius * 0.85;

  return coplanarish || centerNearPlane || d < (a.radius + b.radius) * 0.72;
}

function orbitCrossingPoint(a: OrbitRing, b: OrbitRing): Vec3 {
  const d = dist(a.center, b.center);
  const t = a.radius / (a.radius + b.radius);
  const mid = lerpVec(a.center, b.center, t);
  const liftDir = normalizeVec(addVec(a.normal, b.normal));
  return addVec(mid, scaleVec(liftDir, 0.15 * d));
}

export function computeGravityPairsPure(
  planets: PlanetSnapshot[],
  maxDist = 8,
  maxPerPlanet = 5,
): GravityPairResult[] {
  if (planets.length === 0) return [];

  const cellSize = maxDist;
  const grid = new Map<string, number[]>();

  const cellKey = (x: number, y: number, z: number) =>
    `${Math.floor(x / cellSize)},${Math.floor(y / cellSize)},${Math.floor(z / cellSize)}`;

  for (let i = 0; i < planets.length; i++) {
    const p = planets[i].position;
    const key = cellKey(p.x, p.y, p.z);
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  }

  const edgeMap = new Map<string, GravityPairResult>();

  for (let i = 0; i < planets.length; i++) {
    const pi = planets[i].position;
    const cx = Math.floor(pi.x / cellSize);
    const cy = Math.floor(pi.y / cellSize);
    const cz = Math.floor(pi.z / cellSize);
    const close: { j: number; d: number }[] = [];

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
          if (!bucket) continue;
          for (const j of bucket) {
            if (j === i) continue;
            const d = dist(pi, planets[j].position);
            if (d < maxDist) close.push({ j, d });
          }
        }
      }
    }

    close.sort((a, b) => a.d - b.d);
    const limit = Math.min(maxPerPlanet, close.length);
    for (let k = 0; k < limit; k++) {
      const j = close[k].j;
      const from = Math.min(i, j);
      const to = Math.max(i, j);
      const key = `${from}:${to}`;
      const existing = edgeMap.get(key);
      if (!existing || existing.distance > close[k].d) {
        edgeMap.set(key, { from, to, distance: close[k].d });
      }
    }
  }

  return [...edgeMap.values()].sort((a, b) => a.distance - b.distance);
}

export function computeOrbitCrossingsPure(
  planets: PlanetSnapshot[],
): OrbitCrossingResult[] {
  const rings = planets.map(getOrbitRing).filter((r): r is OrbitRing => r !== null);
  const crossings: OrbitCrossingResult[] = [];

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

export function crossingPlanetIdsPure(crossings: OrbitCrossingResult[]): number[] {
  const ids = new Set<number>();
  crossings.forEach((c) => {
    ids.add(c.planetA);
    ids.add(c.planetB);
  });
  return [...ids];
}

export function serializePlanets(
  planets: {
    id: number;
    activity: number;
    position: { x: number; y: number; z: number };
  }[],
  ringIds?: Set<number>,
): PlanetSnapshot[] {
  return planets.map((p) => ({
    id: p.id,
    activity: p.activity,
    position: { x: p.position.x, y: p.position.y, z: p.position.z },
    ringNormal: ringIds?.has(p.id) ? ringNormalFromEuler(p.id) : undefined,
  }));
}
