import * as THREE from "three";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

export interface BinaryStarPair {
  idA: number;
  idB: number;
  barycenter: THREE.Vector3;
  orbitRadius: number;
  speed: number;
  phase: number;
  tilt: number;
}

function seeded01(seed: number): number {
  return ((seed * 9301 + 49297) % 233280) / 233280;
}

/** Partner or shared-album pairs become binary star systems. */
export function detectBinaryStarPairs(planets: StarChainPlanet[]): BinaryStarPair[] {
  const byId = new Map(planets.map((p) => [p.id, p]));
  const used = new Set<number>();
  const pairs: BinaryStarPair[] = [];

  for (const planet of planets) {
    if (used.has(planet.id)) continue;

    let partner: StarChainPlanet | undefined;
    if (planet.partnerId != null && byId.has(planet.partnerId)) {
      partner = byId.get(planet.partnerId);
    }

    if (!partner && planet.sharedAlbumCount > 2) {
      partner = planets.find(
        (p) =>
          p.id !== planet.id &&
          !used.has(p.id) &&
          p.sharedAlbumCount > 2 &&
          p.position.distanceTo(planet.position) < 8,
      );
    }

    if (!partner || used.has(partner.id)) continue;

    used.add(planet.id);
    used.add(partner.id);

    const barycenter = planet.position.clone().add(partner.position).multiplyScalar(0.5);
    const dist = planet.position.distanceTo(partner.position);
    const orbitRadius = Math.max(0.55, dist * 0.38);

    pairs.push({
      idA: planet.id,
      idB: partner.id,
      barycenter,
      orbitRadius,
      speed: 0.22 + seeded01(planet.id * 173) * 0.18,
      phase: seeded01(planet.id * 191) * Math.PI * 2,
      tilt: (seeded01(planet.id * 197) - 0.5) * 0.6,
    });
  }

  return pairs;
}

export function applyBinaryOrbit(
  pair: BinaryStarPair,
  planets: StarChainPlanet[],
  t: number,
): void {
  const a = planets.find((p) => p.id === pair.idA);
  const b = planets.find((p) => p.id === pair.idB);
  if (!a || !b) return;

  const angle = t * pair.speed + pair.phase;
  const ox = Math.cos(angle) * pair.orbitRadius;
  const oz = Math.sin(angle) * pair.orbitRadius;
  const oy = Math.sin(angle * 0.5 + pair.tilt) * pair.orbitRadius * 0.12;

  a.position.set(pair.barycenter.x + ox, pair.barycenter.y + oy, pair.barycenter.z + oz);
  b.position.set(pair.barycenter.x - ox, pair.barycenter.y - oy, pair.barycenter.z - oz);
}

/** Golden dashed orbit ring points around barycenter. */
export function binaryOrbitRingPoints(
  pair: BinaryStarPair,
  segments = 48,
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        pair.barycenter.x + Math.cos(u) * pair.orbitRadius,
        pair.barycenter.y + Math.sin(u * 0.5 + pair.tilt) * pair.orbitRadius * 0.12,
        pair.barycenter.z + Math.sin(u) * pair.orbitRadius,
      ),
    );
  }
  return pts;
}
