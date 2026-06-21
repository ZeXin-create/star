export type RgbTriplet = [number, number, number];

const colorCache = new Map<string, RgbTriplet>();

/** Sample average RGB from an image URL (0–1 range). Cached by URL. */
export async function extractDominantColor(imageUrl: string): Promise<RgbTriplet> {
  const cached = colorCache.get(imageUrl);
  if (cached) return cached;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("dominant-color: image load failed"));
    img.src = imageUrl;
  });

  const size = 48;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [0.45, 0.35, 0.85];

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 96) continue;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    count += 1;
  }

  const triplet: RgbTriplet =
    count > 0 ? [r / count / 255, g / count / 255, b / count / 255] : [0.45, 0.35, 0.85];

  colorCache.set(imageUrl, triplet);
  return triplet;
}

/** Derive a complementary aurora accent from the dominant hue. */
export function auroraAccentFromDominant([r, g, b]: RgbTriplet): RgbTriplet {
  return [
    Math.min(1, r * 0.55 + 0.35),
    Math.min(1, g * 0.45 + 0.55),
    Math.min(1, b * 0.75 + 0.25),
  ];
}
