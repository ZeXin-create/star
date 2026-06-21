/** Extract 8×8 RGB grid and average star color from an image URL. */
export type MosaicRgb = { r: number; g: number; b: number };
export type MosaicColorGrid = MosaicRgb[][];

export async function extractMosaicColorFromUrl(
  imageUrl: string,
): Promise<{ average: MosaicRgb; grid: MosaicColorGrid }> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("mosaic-color: image load failed"));
    img.src = imageUrl;
  });

  const size = 8;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    const fallback = { r: 120, g: 80, b: 200 };
    return {
      average: fallback,
      grid: Array.from({ length: size }, () => Array(size).fill(fallback)),
    };
  }

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const grid: MosaicColorGrid = [];
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (let row = 0; row < size; row += 1) {
    const rowCells: MosaicRgb[] = [];
    for (let col = 0; col < size; col += 1) {
      const i = (row * size + col) * 4;
      if (data[i + 3] < 96) {
        rowCells.push({ r: 12, g: 4, b: 32 });
        continue;
      }
      const cell = { r: data[i], g: data[i + 1], b: data[i + 2] };
      rowCells.push(cell);
      rSum += cell.r;
      gSum += cell.g;
      bSum += cell.b;
      count += 1;
    }
    grid.push(rowCells);
  }

  const average: MosaicRgb =
    count > 0
      ? {
          r: Math.round(rSum / count),
          g: Math.round(gSum / count),
          b: Math.round(bSum / count),
        }
      : { r: 120, g: 80, b: 200 };

  return { average, grid };
}

export function rgbToCss({ r, g, b }: MosaicRgb): string {
  return `rgb(${r}, ${g}, ${b})`;
}
