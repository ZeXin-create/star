import * as THREE from "three";

/** Map scene camera position to pseudo equatorial coords for the star chart HUD. */
const RA_OFFSET_H = 14.537;
const DEC_OFFSET_DEG = 63.372;

export interface GalaxyEquatorialCoords {
  ra: string;
  dec: string;
}

function formatRa(hours: number): string {
  const h = Math.floor(hours) % 24;
  const remH = hours - Math.floor(hours);
  const m = Math.floor(remH * 60);
  const s = Math.floor((remH * 60 - m) * 60);
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

function formatDec(deg: number): string {
  const sign = deg >= 0 ? "+" : "-";
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const remD = abs - d;
  const m = Math.floor(remD * 60);
  const s = Math.floor((remD * 60 - m) * 60);
  return `${sign}${d}° ${String(m).padStart(2, "0")}' ${String(s).padStart(2, "0")}"`;
}

export function cameraToEquatorial(cameraPos: THREE.Vector3): GalaxyEquatorialCoords {
  const r = Math.max(cameraPos.length(), 0.001);
  const decRad = Math.asin(THREE.MathUtils.clamp(cameraPos.y / r, -1, 1));
  const raRad = Math.atan2(cameraPos.x, -cameraPos.z);

  const decDeg = THREE.MathUtils.radToDeg(decRad) + DEC_OFFSET_DEG;
  const raHours = ((THREE.MathUtils.radToDeg(raRad) + 360) % 360) / 15 + RA_OFFSET_H;

  return {
    ra: formatRa(raHours % 24),
    dec: formatDec(decDeg),
  };
}
