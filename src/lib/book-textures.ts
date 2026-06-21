import * as THREE from "three";
import type { BookPage } from "@/types/book";
import type { ThemeType } from "@/lib/themes";
import { drawConstellationOnCanvas } from "@/lib/constellation-canvas";

const W = 1024;
const H = 1448;

const THEME_PAPER: Record<ThemeType, [string, string, string]> = {
  default: ["#2a2040", "#1e1630", "#14101f"],
  aurora: ["#1a3030", "#142828", "#0e1a20"],
  divine: ["#302818", "#281e10", "#1a1408"],
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fillAlbumPaper(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#faf6ee");
  g.addColorStop(0.55, "#f3ece0");
  g.addColorStop(1, "#e8dfd0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawClothPattern(ctx);
  drawNoise(ctx, W, H);
}

function drawPhotoOnPage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  caption?: string,
  isCover = false,
) {
  fillAlbumPaper(ctx);

  const pad = isCover ? 48 : 64;
  const captionH = caption && !isCover ? 110 : 0;
  const photoW = W - pad * 2;
  const photoH = H - pad * 2 - captionH;
  const px = pad;
  const py = pad;

  ctx.fillStyle = "rgba(0,0,0,0.1)";
  roundRect(ctx, px + 5, py + 6, photoW, photoH, 14);
  ctx.fill();

  ctx.save();
  roundRect(ctx, px, py, photoW, photoH, 14);
  ctx.clip();
  const scale = Math.max(photoW / img.width, photoH / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, px + (photoW - dw) / 2, py + (photoH - dh) / 2, dw, dh);
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, photoW, photoH, 14);
  ctx.stroke();
}

function drawClothPattern(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let i = -H; i < W + H; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let i = -H; i < W + H; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i + H, 0);
    ctx.lineTo(i, H);
    ctx.strokeStyle = "rgba(0,0,0,0.04)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawNoise(ctx: CanvasRenderingContext2D, width = W, height = H) {
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const alpha = Math.random() * 0.06;
    const size = Math.random() * 1.5 + 0.5;
    ctx.fillStyle =
      Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}

function drawGoldText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
) {
  const grad = ctx.createLinearGradient(x, y - size, x + size * 2, y + size);
  grad.addColorStop(0, "#e6c27a");
  grad.addColorStop(0.35, "#f9e0a0");
  grad.addColorStop(0.7, "#c9a03d");
  grad.addColorStop(1, "#e6c27a");
  ctx.font = `600 ${size}px "Songti SC", "Noto Serif SC", serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = grad;
  ctx.shadowColor = "rgba(255,215,0,0.45)";
  ctx.shadowBlur = size * 0.25;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

function fillPaperBase(ctx: CanvasRenderingContext2D, theme: ThemeType) {
  const [a, b, c] = THEME_PAPER[theme];
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, a);
  g.addColorStop(0.5, b);
  g.addColorStop(1, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawClothPattern(ctx);
}

function fillLeatherCover(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#3d2230");
  g.addColorStop(0.45, "#2a1520");
  g.addColorStop(1, "#120a18");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawClothPattern(ctx);
  drawNoise(ctx);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export async function createPageTexture(
  page: BookPage | null,
  theme: ThemeType,
  goldFoil: boolean,
): Promise<THREE.CanvasTexture> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  if (!page) {
    fillAlbumPaper(ctx);
    ctx.font = '400 120px "Songti SC", serif';
    ctx.fillStyle = "rgba(62, 48, 36, 0.06)";
    ctx.textAlign = "center";
    ctx.fillText("✦", W / 2, H / 2 + 40);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  if (page.isConstellationFlyleaf && page.constellation) {
    fillPaperBase(ctx, theme);
    drawConstellationOnCanvas(ctx, page.constellation, W, H, {
      title: page.title ?? page.constellation.title,
    });
  } else if (page.isCover && !page.imageUrl) {
    fillLeatherCover(ctx);
    drawGoldText(ctx, page.title ?? "星忆录", W / 2, H * 0.42, 72);
    if (page.caption) {
      ctx.font = '400 32px "Songti SC", serif';
      ctx.fillStyle = "rgba(251, 191, 36, 0.65)";
      ctx.textAlign = "center";
      ctx.fillText(page.caption, W / 2, H * 0.52);
    }
    drawGoldText(ctx, "✦", W / 2, H * 0.28, 48);
  } else if (page.imageUrl) {
    try {
      const img = await loadImage(page.imageUrl);
      drawPhotoOnPage(ctx, img, page.caption, page.isCover);
      if (page.isCover && page.title) {
        drawGoldText(ctx, page.title, W / 2, H * 0.1, 56);
        if (page.caption) {
          ctx.font = '400 28px "Songti SC", serif';
          ctx.fillStyle = "rgba(251, 191, 36, 0.7)";
          ctx.textAlign = "center";
          ctx.fillText(page.caption, W / 2, H * 0.16);
        }
      }
    } catch {
      fillPaperBase(ctx, theme);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", W / 2, H / 2);
    }
    if (page.caption && !page.isCover) {
      ctx.font = 'italic 400 34px "Songti SC", "Noto Serif SC", serif';
      ctx.fillStyle = "rgba(62, 48, 36, 0.82)";
      ctx.textAlign = "center";
      ctx.fillText(page.caption, W / 2, H - 52);
    }
  } else {
    fillPaperBase(ctx, theme);
    if (page.title) {
      const fn = goldFoil
        ? drawGoldText
        : (c: CanvasRenderingContext2D, t: string, x: number, y: number, s: number) => {
            c.font = `600 ${s}px serif`;
            c.fillStyle = "rgba(255,255,255,0.9)";
            c.textAlign = "center";
            c.fillText(t, x, y);
          };
      fn(ctx, page.title, W / 2, H / 2, 56);
    }
  }

  drawNoise(ctx);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createSpineTexture(spineTitle: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, canvas.width, 0);
  g.addColorStop(0, "#2a1b3d");
  g.addColorStop(0.5, "#1a0f2e");
  g.addColorStop(1, "#0d0620");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(8, 24);
  ctx.lineTo(canvas.width - 8, 24);
  ctx.moveTo(8, canvas.height - 24);
  ctx.lineTo(canvas.width - 8, canvas.height - 24);
  ctx.stroke();

  ctx.font = '500 22px "Songti SC", serif';
  ctx.fillStyle = "rgba(251, 191, 36, 0.75)";
  ctx.textAlign = "center";
  const label = spineTitle.split("").join(" ");
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(label, 0, 8);
  ctx.restore();

  drawClothPattern(ctx);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Memo key for texture cache */
export function pageTextureKey(
  page: BookPage | null,
  theme: ThemeType,
  goldFoil: boolean,
): string {
  if (!page) return `blank-${theme}`;
  return `${page.id}-${page.imageUrl ?? ""}-${theme}-${goldFoil}-${page.title ?? ""}-${page.caption ?? ""}`;
}
