/** Responsive `sizes` hints tuned to common album layouts. */
export const ALBUM_IMAGE_SIZES = {
  grid: "(max-width: 512px) calc((100vw - 48px) / 3), 160px",
  card: "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px",
  hero: "(max-width: 768px) 100vw, 720px",
  lightbox: "min(100vw, 1200px)",
  icon: "48px",
} as const;

export type AlbumImageSizePreset = keyof typeof ALBUM_IMAGE_SIZES;

export function photoThumbUrl(displayUrl: string, thumbUrl?: string | null): string {
  return thumbUrl ?? displayUrl;
}

export function photoSrcForContext(
  photo: { display_url: string; thumb_url?: string | null },
  context: "thumb" | "full",
): string {
  if (context === "thumb") {
    return photoThumbUrl(photo.display_url, photo.thumb_url);
  }
  return photo.display_url;
}
