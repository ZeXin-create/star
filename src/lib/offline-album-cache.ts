import type { AlbumDetail, PhotoItem } from "@/lib/api";
import { assetUrl } from "@/lib/api";

import { openOfflineDb } from "@/lib/offline-db";

const ALBUM_STORE = "albums";
const PINNED_KEY = "stellar-offline-pinned";

export interface CachedAlbumBundle {
  albumId: string;
  album: AlbumDetail;
  photos: PhotoItem[];
  cachedAt: number;
  pinned?: boolean;
  imageUrls?: string[];
}

const openDb = openOfflineDb;

function getPinnedIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(PINNED_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function savePinnedIds(ids: Set<string>) {
  localStorage.setItem(PINNED_KEY, JSON.stringify([...ids]));
}

export async function cacheAlbumBundle(
  albumId: string,
  album: AlbumDetail,
  photos: PhotoItem[],
  options?: { pinned?: boolean; imageUrls?: string[] },
): Promise<void> {
  const pinned = options?.pinned ?? getPinnedIds().has(albumId);
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ALBUM_STORE, "readwrite");
    tx.objectStore(ALBUM_STORE).put({
      albumId,
      album,
      photos,
      cachedAt: Date.now(),
      pinned,
      imageUrls: options?.imageUrls,
    } satisfies CachedAlbumBundle);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  if (pinned) {
    const ids = getPinnedIds();
    ids.add(albumId);
    savePinnedIds(ids);
  }
}

export async function getCachedAlbumBundle(
  albumId: string,
): Promise<CachedAlbumBundle | null> {
  const db = await openDb();
  const result = await new Promise<CachedAlbumBundle | null>((resolve, reject) => {
    const tx = db.transaction(ALBUM_STORE, "readonly");
    const req = tx.objectStore(ALBUM_STORE).get(albumId);
    req.onsuccess = () => resolve((req.result as CachedAlbumBundle) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export async function listCachedAlbumIds(): Promise<string[]> {
  const db = await openDb();
  const result = await new Promise<string[]>((resolve, reject) => {
    const tx = db.transaction(ALBUM_STORE, "readonly");
    const req = tx.objectStore(ALBUM_STORE).getAllKeys();
    req.onsuccess = () => resolve((req.result as string[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export async function listPinnedAlbumIds(): Promise<string[]> {
  return [...getPinnedIds()];
}

export function collectAlbumImageUrls(album: AlbumDetail, photos: PhotoItem[]): string[] {
  const urls = new Set<string>();
  if (album.cover_photo_url) urls.add(assetUrl(album.cover_photo_url));
  for (const p of photos) {
    urls.add(assetUrl(p.display_url));
  }
  return [...urls];
}

export async function prefetchImages(
  urls: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  if (typeof caches === "undefined") return 0;
  const cache = await caches.open("stellar-memories-v2");
  let done = 0;
  for (const url of urls) {
    try {
      const existing = await cache.match(url);
      if (!existing) {
        const res = await fetch(url, { mode: "cors", credentials: "include" });
        if (res.ok) await cache.put(url, res);
      }
      done += 1;
      onProgress?.(done, urls.length);
    } catch {
      done += 1;
      onProgress?.(done, urls.length);
    }
  }
  return done;
}

export async function downloadAlbumForOffline(
  albumId: string,
  album: AlbumDetail,
  photos: PhotoItem[],
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const imageUrls = collectAlbumImageUrls(album, photos);
  await cacheAlbumBundle(albumId, album, photos, { pinned: true, imageUrls });
  await prefetchImages(imageUrls, onProgress);
}

export async function clearOfflineAlbumCache(albumId?: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ALBUM_STORE, "readwrite");
    if (albumId) {
      tx.objectStore(ALBUM_STORE).delete(albumId);
    } else {
      tx.objectStore(ALBUM_STORE).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();

  if (albumId) {
    const ids = getPinnedIds();
    ids.delete(albumId);
    savePinnedIds(ids);
  } else {
    localStorage.removeItem(PINNED_KEY);
  }
}

export async function estimateOfflineStorageBytes(): Promise<number> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
    return 0;
  }
  const est = await navigator.storage.estimate();
  return est.usage ?? 0;
}

export async function listCachedAlbumBundles(): Promise<CachedAlbumBundle[]> {
  const db = await openDb();
  const result = await new Promise<CachedAlbumBundle[]>((resolve, reject) => {
    const tx = db.transaction(ALBUM_STORE, "readonly");
    const req = tx.objectStore(ALBUM_STORE).getAll();
    req.onsuccess = () => resolve((req.result as CachedAlbumBundle[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
