"use client";

import { useCallback, useEffect, useRef } from "react";
import { rgbToCss, type MosaicRgb } from "@/lib/mosaic-color";
import type { MosaicCell } from "@/lib/mosaic-api";

const BG: MosaicRgb = { r: 3, g: 0, b: 20 };

interface MosaicCanvasProps {
  gridSize: number;
  cells: MosaicCell[];
  recentCell?: MosaicCell | null;
  className?: string;
  pixelSize?: number;
  showEmptyPulse?: boolean;
}

export default function MosaicCanvas({
  gridSize,
  cells,
  recentCell,
  className = "",
  pixelSize = 8,
  showEmptyPulse = true,
}: MosaicCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const pulseRef = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = gridSize * pixelSize;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = rgbToCss(BG);
    ctx.fillRect(0, 0, size, size);

    const cellMap = new Map(cells.map((c) => [`${c.row},${c.col}`, c]));

    for (let row = 0; row < gridSize; row += 1) {
      for (let col = 0; col < gridSize; col += 1) {
        const cell = cellMap.get(`${row},${col}`);
        const x = col * pixelSize;
        const y = row * pixelSize;

        if (cell) {
          const isRecent =
            recentCell && recentCell.row === cell.row && recentCell.col === cell.col;
          const glow = isRecent ? 1 + Math.sin(pulseRef.current * 0.2) * 0.35 : 1;
          const r = Math.min(255, Math.round(cell.r * glow));
          const g = Math.min(255, Math.round(cell.g * glow));
          const b = Math.min(255, Math.round(cell.b * glow));
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.fillRect(x, y, pixelSize, pixelSize);
          if (isRecent) {
            ctx.strokeStyle = "rgba(255,255,220,0.85)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, pixelSize - 1, pixelSize - 1);
          }
        } else if (showEmptyPulse) {
          const twinkle =
            0.04 + Math.sin(pulseRef.current * 0.03 + row * 0.4 + col * 0.3) * 0.03;
          ctx.fillStyle = `rgba(80, 60, 140, ${twinkle})`;
          ctx.fillRect(x + pixelSize / 2 - 1, y + pixelSize / 2 - 1, 2, 2);
        }
      }
    }
  }, [cells, gridSize, pixelSize, recentCell, showEmptyPulse]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const animate = () => {
      pulseRef.current += 1;
      draw();
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className={`rounded-xl border border-violet-400/20 shadow-[0_0_40px_rgba(120,80,255,0.15)] ${className}`}
      style={{
        width: gridSize * pixelSize,
        height: gridSize * pixelSize,
        maxWidth: "100%",
        imageRendering: "pixelated",
      }}
      aria-label="星空拼图画布"
    />
  );
}
