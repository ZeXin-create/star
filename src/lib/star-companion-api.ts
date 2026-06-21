import { apiFetch } from "@/lib/api";

export interface StarCompanionState {
  album_id: string;
  warmth: number;
  streak_days: number;
  today_open_both: boolean;
  today_listen_both: boolean;
  today_pages_both: boolean;
  my_open: boolean;
  my_listen: boolean;
  my_pages: boolean;
  partner_open: boolean;
  partner_listen: boolean;
  partner_pages: boolean;
}

export type CompanionActivity = "open" | "listen" | "pages";

export async function fetchStarCompanion(
  albumId: string,
): Promise<StarCompanionState | null> {
  const { data, status } = await apiFetch<StarCompanionState>(
    `/api/albums/${albumId}/companion`,
  );
  if (status === 400) return null;
  return data ?? null;
}

export async function recordCompanionActivity(
  albumId: string,
  activity: CompanionActivity,
): Promise<StarCompanionState | null> {
  const { data } = await apiFetch<StarCompanionState>(
    `/api/albums/${albumId}/companion/activity`,
    {
      method: "POST",
      body: JSON.stringify({ activity }),
    },
  );
  return data ?? null;
}

export function warmthLabel(warmth: number): string {
  if (warmth >= 80) return "炽烈";
  if (warmth >= 50) return "温暖";
  if (warmth >= 25) return "微光";
  return "初燃";
}
