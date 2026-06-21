import * as THREE from "three";
import { pickStarSentence } from "@/lib/galaxy-star-sentences";
import { computeGravityPairsPure } from "@/lib/galaxy-compute-pure";

export interface StarChainSatellite {
  orbitRadius: number;
  speed: number;
  phase: number;
  tiltX: number;
  tiltZ: number;
}

export interface StarChainAsteroidBelt {
  innerRadius: number;
  outerRadius: number;
  particleCount: number;
  tiltX: number;
  tiltZ: number;
  rotationSpeed: number;
}

export interface StarChainPlanet {
  id: number;
  nickname: string;
  activity: number;
  position: THREE.Vector3;
  lastActiveAt: string;
  satellites: StarChainSatellite[];
  asteroidBelt: StarChainAsteroidBelt | null;
  starSentence: string;
  partnerId: number | null;
  sharedAlbumCount: number;
  shareId?: string | null;
  entityId?: string;
  mosaicEnabled?: boolean;
  mosaicFillRatio?: number;
  mosaicImageUrl?: string | null;
}

export interface StarChainLink {
  from: number;
  to: number;
}

const SPHERE_RADIUS = 15;

const NICKNAME_PARTS_A = [
  "星尘",
  "月光",
  "银河",
  "暮色",
  "晨曦",
  "极光",
  "流云",
  "晚风",
  "浅梦",
  "深空",
  "拾光",
  "听风",
  "望星",
  "云间",
  "潮汐",
];

const NICKNAME_PARTS_B = [
  "旅人",
  "恋人",
  "漫游者",
  "守望者",
  "信使",
  "诗人",
  "织梦者",
  "追光者",
  "拾忆人",
  "观星者",
  "漫步者",
  "记录官",
  "引路人",
  "传书使",
  "造梦师",
];

/** Uniform random point inside a sphere (radius r). */
function randomInSphere(r: number): THREE.Vector3 {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const radius = r * Math.cbrt(Math.random());
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
    radius * Math.cos(phi),
  );
}

function makeNickname(index: number): string {
  const a = NICKNAME_PARTS_A[index % NICKNAME_PARTS_A.length];
  const b =
    NICKNAME_PARTS_B[
      Math.floor(index / NICKNAME_PARTS_A.length) % NICKNAME_PARTS_B.length
    ];
  const suffix = index > 30 ? String((index % 90) + 1) : "";
  return `${a}${b}${suffix}`;
}

export function activityToColor(
  activity: number,
  target = new THREE.Color(),
): THREE.Color {
  return target.lerpColors(
    new THREE.Color("#2563eb"),
    new THREE.Color("#fbbf24"),
    activity,
  );
}

/** Contrasting hue for satellite bodies. */
export function contrastPlanetColor(
  activity: number,
  target = new THREE.Color(),
): THREE.Color {
  return target.lerpColors(
    new THREE.Color("#f472b6"),
    new THREE.Color("#34d399"),
    1 - activity,
  );
}

const DORMANT_MS = 7 * 24 * 60 * 60 * 1000;

export function isPlanetDormant(
  planet: StarChainPlanet,
  now: Date = new Date(),
): boolean {
  const last = new Date(planet.lastActiveAt).getTime();
  return now.getTime() - last > DORMANT_MS;
}

function seeded01(seed: number): number {
  return ((seed * 9301 + 49297) % 233280) / 233280;
}

function randomLastActiveAt(planetId: number): string {
  const daysAgo = Math.floor(seeded01(planetId * 19 + 7) * 45);
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(Math.floor(seeded01(planetId * 41) * 24));
  d.setMinutes(Math.floor(seeded01(planetId * 67) * 60));
  return d.toISOString();
}

function buildAsteroidBelt(planetId: number): StarChainAsteroidBelt | null {
  if (seeded01(planetId * 137 + 3) >= 0.1) return null;

  return {
    innerRadius: 2.0 + seeded01(planetId * 139) * 0.55,
    outerRadius: 2.85 + seeded01(planetId * 141) * 0.65,
    particleCount: 100 + Math.floor(seeded01(planetId * 143) * 201),
    tiltX: (seeded01(planetId * 149) - 0.5) * 1.2,
    tiltZ: (seeded01(planetId * 151) - 0.5) * 1.2,
    rotationSpeed: 0.001 + seeded01(planetId * 157) * 0.003,
  };
}

function buildSatellites(planetId: number): StarChainSatellite[] {
  if (seeded01(planetId * 31 + 11) >= 0.3) return [];

  const count = 1 + Math.floor(seeded01(planetId * 53) * 3);
  return Array.from({ length: count }, (_, i) => ({
    orbitRadius: 1.35 + seeded01(planetId * 71 + i) * 0.85,
    speed: 0.35 + seeded01(planetId * 89 + i * 3) * 1.1,
    phase: seeded01(planetId * 97 + i * 5) * Math.PI * 2,
    tiltX: (seeded01(planetId * 101 + i) - 0.5) * 0.9,
    tiltZ: (seeded01(planetId * 103 + i) - 0.5) * 0.9,
  }));
}

function assignPartnerData(planets: StarChainPlanet[]): void {
  for (let i = 0; i < planets.length - 1; i += 2) {
    if (seeded01(i * 211 + 5) >= 0.18) continue;
    const a = planets[i];
    const b = planets[i + 1];
    const albums = 2 + Math.floor(seeded01(i * 223) * 4);
    a.partnerId = b.id;
    b.partnerId = a.id;
    a.sharedAlbumCount = albums;
    b.sharedAlbumCount = albums;
    const mid = a.position.clone().add(b.position).multiplyScalar(0.5);
    a.position.lerp(mid, 0.35);
    b.position.lerp(mid, 0.35);
  }

  planets.forEach((p) => {
    if (p.partnerId == null && seeded01(p.id * 229) < 0.08) {
      p.sharedAlbumCount = 3 + Math.floor(seeded01(p.id * 233) * 3);
    }
  });
}

export const CAMERA_FLY_DURATION_S = 1.55;

export const MOCK_PLANETS_COUNT = 200;
export const MOCK_STAR_LINKS_COUNT = 80;

export function generateStarChainMock(
  planetCount = MOCK_PLANETS_COUNT,
  linkCount = MOCK_STAR_LINKS_COUNT,
): { planets: StarChainPlanet[]; links: StarChainLink[] } {
  const planets: StarChainPlanet[] = Array.from({ length: planetCount }, (_, id) => ({
    id,
    nickname: makeNickname(id),
    activity: Math.random(),
    position: randomInSphere(SPHERE_RADIUS),
    lastActiveAt: randomLastActiveAt(id),
    satellites: buildSatellites(id),
    asteroidBelt: buildAsteroidBelt(id),
    starSentence: pickStarSentence(id),
    partnerId: null,
    sharedAlbumCount: Math.floor(seeded01(id * 241) * 3),
  }));

  assignPartnerData(planets);

  const edgeKeys = new Set<string>();
  const links: StarChainLink[] = [];
  let attempts = 0;
  const maxAttempts = linkCount * 30;

  while (links.length < linkCount && attempts < maxAttempts) {
    attempts += 1;
    const from = Math.floor(Math.random() * planetCount);
    const to = Math.floor(Math.random() * planetCount);
    if (from === to) continue;
    const key = from < to ? `${from}:${to}` : `${to}:${from}`;
    if (edgeKeys.has(key)) continue;
    edgeKeys.add(key);
    links.push({ from, to });
  }

  return { planets, links };
}

/** Build arc curve between two planet positions. */
export function buildLinkCurve(
  a: THREE.Vector3,
  b: THREE.Vector3,
): THREE.CatmullRomCurve3 {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dist = a.distanceTo(b);
  const lift = Math.max(1.2, dist * 0.22);
  const perp = new THREE.Vector3()
    .crossVectors(a.clone().normalize(), b.clone().normalize())
    .normalize();
  if (perp.lengthSq() < 0.01) {
    perp.set(0, 1, 0);
  }
  mid.add(perp.multiplyScalar(lift * (0.6 + Math.random() * 0.4)));
  return new THREE.CatmullRomCurve3([a.clone(), mid, b.clone()]);
}

/** Build a gentle arc between two planet positions. */
export function arcPoints(
  a: THREE.Vector3,
  b: THREE.Vector3,
  segments = 24,
): THREE.Vector3[] {
  return buildLinkCurve(a, b).getPoints(segments);
}

/** Map activity 0–1 to 1–5 star rating. */
export function activityToStarCount(activity: number): number {
  return Math.max(1, Math.min(5, Math.round(activity * 4 + 1)));
}

export interface GravityPair {
  from: number;
  to: number;
  distance: number;
}

/** Planet pairs closer than maxDist; each planet keeps at most maxPerPlanet edges. */
export function computeGravityPairs(
  planets: StarChainPlanet[],
  maxDist = 8,
  maxPerPlanet = 5,
): GravityPair[] {
  const snapshots = planets.map((p) => ({
    id: p.id,
    activity: p.activity,
    position: { x: p.position.x, y: p.position.y, z: p.position.z },
  }));
  return computeGravityPairsPure(snapshots, maxDist, maxPerPlanet);
}

/** Planets in top `percent` by activity (default 20%). */
export function getHighActivityPlanetIds(
  planets: StarChainPlanet[],
  percent = 0.2,
): Set<number> {
  const count = Math.max(1, Math.ceil(planets.length * percent));
  return new Set(
    [...planets]
      .sort((a, b) => b.activity - a.activity)
      .slice(0, count)
      .map((p) => p.id),
  );
}

export function buildPlanetDecorations(planetId: number): {
  satellites: StarChainSatellite[];
  asteroidBelt: StarChainAsteroidBelt | null;
} {
  return {
    satellites: buildSatellites(planetId),
    asteroidBelt: buildAsteroidBelt(planetId),
  };
}

export const GALAXY_CHAIN_SPHERE_RADIUS = SPHERE_RADIUS;

export {
  GALAXY_LOD_DISTANCE,
  GALAXY_LOD_FULL,
  GALAXY_LOD_DOT,
  GALAXY_LOD_HIDE,
  GALAXY_LOD_SATELLITE,
  GALAXY_LOD_ASTEROID,
  GALAXY_LOD_LINKS,
  GALAXY_LOD_HOVER,
  getPlanetLodTier,
} from "@/lib/galaxy-performance-config";
