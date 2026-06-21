import type { Locale } from "@/lib/i18n";
import { formatRelativeTime } from "@/lib/i18n/format";
import { apiUrl, getToken } from "@/lib/api";
import { getVisitorKey } from "@/lib/visitor";
import type { GalaxyDiaryEntry } from "@/lib/galaxy-diary-storage";

export interface GalaxyWishTrail {
  start_x: number;
  start_y: number;
  start_z: number;
  end_x: number;
  end_y: number;
  end_z: number;
}

export interface GalaxyWish {
  id: string;
  nickname: string;
  wish_text: string;
  created_at: string;
  trail: GalaxyWishTrail | null;
}

export function formatWishTime(iso: string, locale: Locale = "zh"): string {
  return formatRelativeTime(locale, iso);
}

export function wishToDiaryEntry(wish: GalaxyWish): GalaxyDiaryEntry {
  const timeLabel = formatWishTime(wish.created_at);
  return {
    id: wish.id,
    text: wish.wish_text,
    nickname: wish.nickname,
    createdAt: wish.created_at,
    kind: "wish",
    floatLabel: `${wish.nickname} 在 ${timeLabel} 许下了愿望`,
  };
}

export async function fetchGalaxyWishes(limit = 20): Promise<GalaxyWish[]> {
  const res = await fetch(apiUrl(`/api/galaxy/wishes?limit=${limit}`), {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`愿望加载失败（${res.status}）`);
  }
  const data = (await res.json()) as { wishes: GalaxyWish[] };
  return data.wishes;
}

export async function createGalaxyWish(
  wishText: string,
  options?: {
    nickname?: string;
    trail?: GalaxyWishTrail;
  },
): Promise<GalaxyWish> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(apiUrl("/api/galaxy/wishes"), {
    method: "POST",
    headers,
    body: JSON.stringify({
      wish_text: wishText,
      nickname: options?.nickname,
      visitor_key: token ? undefined : getVisitorKey(),
      trail: options?.trail,
    }),
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    const detail = (json as { detail?: string }).detail;
    throw new Error(typeof detail === "string" ? detail : `许愿失败（${res.status}）`);
  }

  const data = (await res.json()) as { wish: GalaxyWish };
  return data.wish;
}
