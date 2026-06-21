import type { PhotoItem } from "@/lib/api";

/** Prefer EXIF taken_at; fall back to updated_at; recent uploads weigh lightly. */
export function getPhotoTimestamp(photo: PhotoItem, now = Date.now()): number {
  const raw = photo.taken_at ?? photo.updated_at;
  if (raw) {
    const t = new Date(raw).getTime();
    if (!Number.isNaN(t)) return t;
  }
  return now;
}

/** Older photos receive higher weight — power curve favors distant memories. */
export function getPhotoAgeWeight(photo: PhotoItem, now = Date.now()): number {
  const ageMs = Math.max(0, now - getPhotoTimestamp(photo, now));
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  return Math.pow(ageDays + 1, 1.35);
}

/** Weighted random pick; older photos are more likely. */
export function pickWeightedRandomPhoto(
  photos: PhotoItem[],
  rng: () => number = Math.random,
  now = Date.now(),
): PhotoItem | null {
  if (photos.length === 0) return null;
  if (photos.length === 1) return photos[0];

  const weights = photos.map((p) => getPhotoAgeWeight(p, now));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng() * total;

  for (let i = 0; i < photos.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return photos[i];
  }

  return photos[photos.length - 1];
}
