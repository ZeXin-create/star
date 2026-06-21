import * as THREE from "three";
import { GALAXY_SPIRAL_PARTICLES, GALAXY_TEXTURE } from "@/lib/galaxy-performance-config";

/** Tighter radial gradient for planet rim bloom. */
export function createRimGlowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, c * 0.35, c, c, c);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.62, "rgba(255,255,255,0)");
  g.addColorStop(0.78, "rgba(255,255,255,0.75)");
  g.addColorStop(0.92, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Warm galactic core bloom texture. */
export function createCoreGlowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, "rgba(255,220,160,1)");
  g.addColorStop(0.2, "rgba(255,180,90,0.85)");
  g.addColorStop(0.45, "rgba(255,140,60,0.35)");
  g.addColorStop(0.72, "rgba(255,100,40,0.08)");
  g.addColorStop(1, "rgba(255,80,20,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial glow for planet halos (Sprite). */
export function createGlowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.15, "rgba(255,255,255,0.75)");
  g.addColorStop(0.45, "rgba(255,255,255,0.2)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Procedural noise for nebula planes (optional seed + box blur passes). */
export function createNoiseTexture(
  w = GALAXY_TEXTURE.noise,
  h = GALAXY_TEXTURE.noise,
  seed = 0,
  blurPasses = 0,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const imageData = ctx.createImageData(w, h);
  const data = imageData.data;
  const rng = seededRandom(seed);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const n =
        rng() * 0.55 +
        rng() * 0.25 +
        Math.sin(x * 0.02 + seed) * Math.cos(y * 0.015 + seed * 0.7) * 0.2;
      data[i] = 90 + n * 100;
      data[i + 1] = 70 + n * 80;
      data[i + 2] = 160 + n * 90;
      data[i + 3] = Math.floor(Math.min(255, n * n * 140 + 20));
    }
  }

  if (blurPasses > 0) {
    boxBlur(imageData, w, h, blurPasses);
  }

  ctx.putImageData(imageData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = blurPasses > 0 ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = blurPasses === 0;
  return tex;
}

function boxBlur(imageData: ImageData, w: number, h: number, passes: number) {
  const src = new Uint8ClampedArray(imageData.data);
  const dst = new Uint8ClampedArray(imageData.data.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const i = (ny * w + nx) * 4;
            r += src[i];
            g += src[i + 1];
            b += src[i + 2];
            a += src[i + 3];
            count++;
          }
        }
        const o = (y * w + x) * 4;
        dst[o] = r / count;
        dst[o + 1] = g / count;
        dst[o + 2] = b / count;
        dst[o + 3] = a / count;
      }
    }
    src.set(dst);
  }
  imageData.data.set(src);
}

/** Deterministic PRNG for procedural textures. */
function seededRandom(seed: number): () => number {
  let s = seed % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** Marble-like planet surface texture. */
export function createMarbleTexture(
  seed: number,
  size = 128,
  grayscale = false,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;

  const rand = seededRandom(seed);
  const baseHue = 200 + rand() * 40;
  const veinHue = 35 + rand() * 25;
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const nx = x / size;
      const ny = y / size;
      const n1 = Math.sin(nx * 10 + phase1) * Math.cos(ny * 9 + phase2);
      const n2 = Math.sin((nx + ny) * 14 + seed * 0.01);
      const n3 = Math.sin(nx * 22 - ny * 18 + seed * 0.02) * 0.5;
      const v = (n1 * 0.4 + n2 * 0.35 + n3 + 1) * 0.5;
      const vein = Math.pow(Math.abs(Math.sin(nx * 16 + ny * 11 + seed * 0.03)), 2.4);

      const mix = v * 0.72 + vein * 0.28;
      const h = baseHue * (1 - mix) + veinHue * mix;
      const s = 55 + mix * 35;
      const l = 28 + v * 42;

      const c = hslToRgb(h / 360, s / 100, l / 100);
      if (grayscale) {
        const lum = Math.round(c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114);
        const dim = Math.round(lum * 0.42 + 18);
        data[i] = dim;
        data[i + 1] = dim;
        data[i + 2] = dim;
      } else {
        data[i] = c[0];
        data[i + 1] = c[1];
        data[i + 2] = c[2];
      }
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const r = hueToChannel(p, q, h + 1 / 3);
  const g = hueToChannel(p, q, h);
  const b = hueToChannel(p, q, h - 1 / 3);
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function hueToChannel(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

/** LOD billboard — tinted disc for distant planets. */
export function createPlanetLodTexture(
  color: THREE.Color,
  size = 64,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const hex = `#${color.getHexString()}`;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, hex);
  g.addColorStop(0.55, hex);
  g.addColorStop(0.85, hex);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** CSS-style ease-out-elastic approximation (amplitude 1, period 0.45). */
export function easeOutElastic(t: number): number {
  if (t === 0 || t === 1) return t;
  const p = 0.45;
  return Math.pow(2, -10 * t) * Math.sin(((t - p / 4) * (2 * Math.PI)) / p) + 1;
}

/** Sleep emoji billboard for dormant planets. */
export function createSleepIconTexture(size = 96): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  ctx.font = `${size * 0.72}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("💤", size / 2, size / 2 + size * 0.04);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Single character sprite for rotating name ring. */
export function createRingCharTexture(
  char: string,
  color: string,
  size = 128,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  ctx.font = `bold ${Math.floor(size * 0.52)}px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = color;
  ctx.shadowBlur = size * 0.12;
  ctx.fillText(char, size / 2, size / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Comic-style speech bubble with nickname + star sentence. */
export function createSpeechBubbleTexture(
  nickname: string,
  sentence: string,
  w = 420,
  h = 160,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  const r = 18;
  ctx.fillStyle = "rgba(15,10,35,0.88)";
  ctx.strokeStyle = "rgba(196,181,253,0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r, 8);
  ctx.lineTo(w - r, 8);
  ctx.quadraticCurveTo(w - 8, 8, w - 8, r);
  ctx.lineTo(w - 8, h - 36);
  ctx.quadraticCurveTo(w - 8, h - 28, w - r, h - 28);
  ctx.lineTo(w * 0.42, h - 28);
  ctx.lineTo(w * 0.36, h - 6);
  ctx.lineTo(w * 0.3, h - 28);
  ctx.lineTo(r, h - 28);
  ctx.quadraticCurveTo(8, h - 28, 8, h - 36 - r);
  ctx.lineTo(8, r);
  ctx.quadraticCurveTo(8, 8, r, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#c4b5fd";
  ctx.font = 'bold 22px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(`✦ ${nickname}`, 22, 38);

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = '16px "PingFang SC", "Noto Sans SC", sans-serif';
  wrapCanvasText(ctx, sentence, 22, 68, w - 44, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  let line = "";
  let cy = y;
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = ch;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

/** Short diary phrase for floating 3D text. */
export function createDiaryFloatTexture(text: string, size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, 64);
  ctx.font = '13px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillStyle = "rgba(226,232,240,0.85)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const snippet = text.length > 22 ? `${text.slice(0, 22)}…` : text;
  ctx.fillText(snippet, size / 2, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Wish announcement for floating 3D text (warm gold tint). */
export function createWishFloatTexture(text: string, size = 320): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, 64);
  ctx.font = '13px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillStyle = "rgba(253,230,138,0.9)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const snippet = text.length > 26 ? `${text.slice(0, 26)}…` : text;
  ctx.fillText(`✦ ${snippet}`, size / 2, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Tiny bright point for far-distance planet LOD. */
export function createPlanetDotTexture(size = 32): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Spiral galaxy arm texture for distant backdrop. */
export function createSpiralGalaxyTexture(
  size = GALAXY_TEXTURE.spiral,
  particleCount = GALAXY_SPIRAL_PARTICLES,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#030014";
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  for (let arm = 0; arm < 2; arm++) {
    const armOffset = arm * Math.PI;
    for (let i = 0; i < particleCount; i++) {
      const t = i / particleCount;
      const theta = armOffset + t * Math.PI * 3.6;
      const r = t * size * 0.46;
      const x = cx + Math.cos(theta) * r + (Math.random() - 0.5) * 6;
      const y = cy + Math.sin(theta) * r + (Math.random() - 0.5) * 6;
      const alpha = (1 - t) * (0.08 + Math.random() * 0.22);
      const hue = 240 + t * 40 + arm * 18;
      ctx.fillStyle = `hsla(${hue}, 55%, ${55 + t * 20}%, ${alpha})`;
      ctx.fillRect(x, y, 0.9 + Math.random() * 1.2, 0.9 + Math.random() * 1.2);
    }
  }

  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.48);
  glow.addColorStop(0, "rgba(196,181,253,0.18)");
  glow.addColorStop(0.35, "rgba(99,102,241,0.08)");
  glow.addColorStop(1, "rgba(3,0,20,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Smoke-like dark texture for interstellar dust lanes. */
export function createDustSmokeTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rng = seededRandom(73);

  ctx.fillStyle = "rgb(8,6,14)";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = size * (0.08 + rng() * 0.22);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${0.35 + rng() * 0.35})`);
    g.addColorStop(0.55, `rgba(12,8,20,${0.15 + rng() * 0.2})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Equirectangular Milky Way panorama for inner sphere background. */
export function createMilkyWayPanoramaTexture(
  width = 2048,
  height = 1024,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const rng = seededRandom(911);

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#020010");
  bg.addColorStop(0.35, "#050018");
  bg.addColorStop(0.5, "#0a0028");
  bg.addColorStop(0.65, "#050018");
  bg.addColorStop(1, "#020010");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const bandY = height * 0.5;
  const band = ctx.createLinearGradient(
    0,
    bandY - height * 0.18,
    0,
    bandY + height * 0.18,
  );
  band.addColorStop(0, "rgba(255,200,120,0)");
  band.addColorStop(0.35, "rgba(255,210,140,0.12)");
  band.addColorStop(0.5, "rgba(255,230,180,0.28)");
  band.addColorStop(0.65, "rgba(200,180,255,0.14)");
  band.addColorStop(1, "rgba(120,160,255,0)");
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, width, height);

  for (let arm = 0; arm < 4; arm++) {
    const phase = (arm / 4) * Math.PI * 2;
    for (let i = 0; i < 3200; i++) {
      const t = i / 3200;
      const theta = phase + t * Math.PI * 5.5;
      const rNorm = Math.pow(t, 0.85);
      const u = ((theta / (Math.PI * 2)) * 0.5 + 0.5 + rng() * 0.02) % 1;
      const v =
        bandY / height + Math.sin(theta * 0.5) * rNorm * 0.14 + (rng() - 0.5) * 0.012;
      const x = u * width;
      const y = THREE.MathUtils.clamp(v * height, 0, height - 1);
      const alpha = (1 - t) * (0.04 + rng() * 0.14);
      const hue = 42 + t * 55 + arm * 8;
      ctx.fillStyle = `hsla(${hue}, ${55 + t * 25}%, ${52 + t * 18}%, ${alpha})`;
      ctx.fillRect(x, y, 1.2 + rng() * 1.8, 1.2 + rng() * 1.8);
    }
  }

  for (let i = 0; i < 6; i++) {
    const x0 = rng() * width;
    const y0 = bandY + (rng() - 0.5) * height * 0.12;
    const w = width * (0.08 + rng() * 0.14);
    const h = height * (0.015 + rng() * 0.025);
    ctx.fillStyle = `rgba(0,0,0,${0.18 + rng() * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(x0, y0, w, h, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const core = ctx.createRadialGradient(
    width * 0.52,
    bandY,
    0,
    width * 0.52,
    bandY,
    width * 0.12,
  );
  core.addColorStop(0, "rgba(255,240,200,0.55)");
  core.addColorStop(0.25, "rgba(255,200,120,0.28)");
  core.addColorStop(0.6, "rgba(180,140,255,0.08)");
  core.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
