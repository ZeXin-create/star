import * as THREE from "three";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

export interface ScreenPoint {
  x: number;
  y: number;
}

/** Ray-casting point-in-polygon (screen space). */
export function pointInPolygon(point: ScreenPoint, polygon: ScreenPoint[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const _proj = new THREE.Vector3();

export function projectPlanetToScreen(
  planet: StarChainPlanet,
  camera: THREE.Camera,
  width: number,
  height: number,
): ScreenPoint {
  _proj.copy(planet.position).project(camera);
  return {
    x: (_proj.x * 0.5 + 0.5) * width,
    y: (-_proj.y * 0.5 + 0.5) * height,
  };
}

export function planetsInLasso(
  planets: StarChainPlanet[],
  polygon: ScreenPoint[],
  camera: THREE.Camera,
  width: number,
  height: number,
): StarChainPlanet[] {
  if (polygon.length < 3) return [];
  return planets.filter((p) => {
    const screen = projectPlanetToScreen(p, camera, width, height);
    return pointInPolygon(screen, polygon);
  });
}
