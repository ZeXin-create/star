import { apiFetch, apiUrl } from "@/lib/api";

export interface ConstellationStar {
  id: string;
  role: string;
  label: string;
  sign: string | null;
  sign_label: string;
  x: number;
  y: number;
  z: number;
  story: string;
}

export interface ConstellationData {
  title: string;
  stars: ConstellationStar[];
  edges: number[][];
  generated_at: string;
  llm_enhanced?: boolean;
}

const ROLE_COLORS: Record<string, string> = {
  owner: "#a78bfa",
  partner: "#f472b6",
  meeting: "#38bdf8",
  anniversary: "#fbbf24",
  heart: "#fde68a",
};

export function constellationStarColor(role: string): string {
  return ROLE_COLORS[role] ?? "#c4b5fd";
}

export async function fetchAlbumConstellation(
  albumId: string,
): Promise<ConstellationData | null> {
  const { data, status } = await apiFetch<{ constellation: ConstellationData }>(
    `/api/albums/${albumId}/constellation`,
  );
  if (status === 404) return null;
  return data?.constellation ?? null;
}

export async function generateAlbumConstellation(
  albumId: string,
): Promise<ConstellationData> {
  const { data, error } = await apiFetch<{ constellation: ConstellationData }>(
    `/api/albums/${albumId}/constellation/generate`,
    { method: "POST" },
  );
  if (error || !data?.constellation) {
    throw new Error(error ?? "星座故事生成失败");
  }
  return data.constellation;
}

export async function fetchShareConstellation(
  shareId: string,
): Promise<ConstellationData | null> {
  const res = await fetch(apiUrl(`/api/share/${shareId}/constellation`));
  if (res.status === 404) return null;
  if (!res.ok) return null;
  const json = (await res.json()) as { constellation: ConstellationData };
  return json.constellation ?? null;
}

export function constellationSummary(data: ConstellationData): string {
  const heart = data.stars.find((s) => s.role === "heart");
  return heart?.story ?? data.stars[0]?.story ?? data.title;
}
