import type { ConstellationData } from "@/lib/constellation";
import { constellationStarColor } from "@/lib/constellation";

/** Project 3D star coords to 2D canvas space within a bounding box. */
function projectStars(
  data: ConstellationData,
  width: number,
  height: number,
  pad: number,
) {
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const cx = width / 2;
  const cy = height / 2;

  return data.stars.map((star) => {
    const px = cx + star.x * innerW * 0.38;
    const py = cy - star.y * innerH * 0.38;
    return { star, px, py };
  });
}

export function drawConstellationOnCanvas(
  ctx: CanvasRenderingContext2D,
  data: ConstellationData,
  width: number,
  height: number,
  options?: { title?: string; showStories?: boolean },
) {
  const pad = 48;
  const projected = projectStars(data, width, height, pad);

  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.02)";
  for (let i = 0; i < 80; i++) {
    const sx = Math.random() * width;
    const sy = Math.random() * height;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.random() * 1.2 + 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(196,181,253,0.35)";
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  for (const [a, b] of data.edges) {
    const p1 = projected[a];
    const p2 = projected[b];
    if (!p1 || !p2) continue;
    ctx.beginPath();
    ctx.moveTo(p1.px, p1.py);
    ctx.lineTo(p2.px, p2.py);
    ctx.stroke();
  }
  ctx.restore();

  for (const { star, px, py } of projected) {
    const color = constellationStarColor(star.role);
    const r = star.role === "heart" ? 6 : 4;

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.font = '500 18px "Songti SC", "Noto Serif SC", serif';
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.textAlign = "center";
    ctx.fillText(star.label.slice(0, 8), px, py - 14);

    if (star.sign_label && star.role !== "heart") {
      ctx.font = '400 13px "Songti SC", serif';
      ctx.fillStyle = "rgba(196,181,253,0.55)";
      ctx.fillText(star.sign_label, px, py + 24);
    }
  }

  const title = options?.title ?? data.title;
  ctx.font = '600 36px "Songti SC", "Noto Serif SC", serif';
  ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
  ctx.textAlign = "center";
  ctx.fillText(title, width / 2, pad + 8);

  if (options?.showStories !== false) {
    const snippet =
      data.stars.find((s) => s.role === "heart")?.story ?? data.stars[0]?.story;
    if (snippet) {
      ctx.font = '400 22px "Songti SC", "Noto Serif SC", serif';
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      wrapText(ctx, snippet, width / 2, height - pad - 40, width - pad * 2, 28);
    }
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const chars = [...text];
  let line = "";
  const lines: string[] = [];

  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, x, startY + i * lineHeight);
  });
}
