import { apiFetch, apiUrl, assetUrl, getToken, getWsApiBase } from "@/lib/api";

export interface MosaicCell {
  id: string;
  cell_index: number;
  row: number;
  col: number;
  r: number;
  g: number;
  b: number;
  photo_id: string;
  nickname: string | null;
  placed_at: string;
}

export interface MosaicSession {
  album_id: string;
  enabled: boolean;
  open: boolean;
  closed_at: string | null;
  grid_size: number;
  cell_count: number;
  filled_count: number;
  fill_ratio: number;
  image_url: string | null;
  cells: MosaicCell[];
}

export async function fetchAlbumMosaic(albumId: string): Promise<MosaicSession> {
  const { data } = await apiFetch<{ mosaic: MosaicSession }>(
    `/api/mosaic/albums/${albumId}`,
  );
  return data!.mosaic;
}

export async function fetchShareMosaic(shareId: string): Promise<MosaicSession> {
  const res = await fetch(apiUrl(`/api/share/${shareId}/mosaic`), {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`星空拼图加载失败（${res.status}）`);
  }
  const json = (await res.json()) as { mosaic: MosaicSession };
  return json.mosaic;
}

export async function updateMosaicSettings(
  albumId: string,
  body: { enabled?: boolean; close?: boolean },
): Promise<MosaicSession> {
  const { data } = await apiFetch<{ mosaic: MosaicSession }>(
    `/api/mosaic/albums/${albumId}/settings`,
    { method: "PUT", body: JSON.stringify(body) },
  );
  return data!.mosaic;
}

export async function placeMosaicCell(
  albumId: string,
  photoId: string,
  rgb?: { r: number; g: number; b: number },
): Promise<{ cell: MosaicCell; mosaic: MosaicSession }> {
  const { data } = await apiFetch<{ cell: MosaicCell; mosaic: MosaicSession }>(
    `/api/mosaic/albums/${albumId}/place`,
    {
      method: "POST",
      body: JSON.stringify({
        photo_id: photoId,
        r: rgb?.r,
        g: rgb?.g,
        b: rgb?.b,
      }),
    },
  );
  return data!;
}

export async function backfillMosaic(albumId: string): Promise<MosaicSession> {
  const { data } = await apiFetch<{ placed: number; mosaic: MosaicSession }>(
    `/api/mosaic/albums/${albumId}/backfill`,
    { method: "POST" },
  );
  return data!.mosaic;
}

export async function exportMosaicImage(albumId: string): Promise<string> {
  const { data } = await apiFetch<{ image_url: string }>(
    `/api/mosaic/albums/${albumId}/export`,
    { method: "POST" },
  );
  return assetUrl(data!.image_url);
}

export function mosaicWsUrl(albumId: string, shareId?: string): string {
  const wsBase = getWsApiBase().replace(/^http/, "ws");
  const token = getToken();
  const params = new URLSearchParams();
  if (token) params.set("token", token);
  if (shareId) params.set("share_id", shareId);
  const qs = params.toString();
  return `${wsBase}/ws/mosaic/${albumId}${qs ? `?${qs}` : ""}`;
}
