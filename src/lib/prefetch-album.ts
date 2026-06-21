import { apiFetch, getToken } from "@/lib/api";
import { shouldPrefetch } from "@/lib/network-adaptive";

const prefetched = new Set<string>();

/** Warm album detail + photos API while hovering dashboard cards. */
export function prefetchAlbumData(albumId: string): void {
  if (prefetched.has(albumId)) return;
  if (!getToken()) return;
  if (!shouldPrefetch()) return;

  prefetched.add(albumId);

  void apiFetch(`/api/albums/${albumId}`);
  void apiFetch(`/api/albums/${albumId}/photos`);
}
