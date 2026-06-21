import { SERVER_API_BASE } from "@/lib/api";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export function serverAssetUrl(path: string): string {
  if (path.startsWith("http")) return path;
  return `${SERVER_API_BASE}${path}`;
}

export interface SharedAlbumMeta {
  name: string;
  star_sentence: string | null;
  cover_photo_url: string | null;
  view_count: number;
}

export interface SharePhotoMeta {
  display_url: string;
}

export interface ShareApiResponse {
  album: SharedAlbumMeta;
  photos: SharePhotoMeta[];
}

export async function fetchShareAlbum(shareId: string): Promise<ShareApiResponse | null> {
  try {
    const res = await fetch(`${SERVER_API_BASE}/api/share/${shareId}?track=false`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return res.json() as Promise<ShareApiResponse>;
  } catch {
    return null;
  }
}

export function getShareOgImage(data: ShareApiResponse): string | undefined {
  const cover = data.album.cover_photo_url;
  if (cover) return serverAssetUrl(cover);

  const firstPhoto = data.photos[0];
  if (firstPhoto?.display_url) return serverAssetUrl(firstPhoto.display_url);

  return undefined;
}

export function getSharePageUrl(shareId: string): string {
  return `${APP_URL}/share/${shareId}`;
}
