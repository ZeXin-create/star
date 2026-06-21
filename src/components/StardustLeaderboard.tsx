"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Crown } from "lucide-react";
import AlbumImage from "@/components/AlbumImage";
import PhotoRatingStars from "@/components/PhotoRatingStars";
import { apiFetch, type PhotoItem } from "@/lib/api";
import { photoThumbUrl } from "@/lib/photo-display";
import { glassCardStatic } from "@/lib/ui";

interface LeaderboardEntry {
  rank: number;
  id: string;
  display_url: string;
  thumb_url?: string | null;
  caption: string | null;
  stardust_score: number;
  rating_count: number;
}

interface TodayStar {
  id: string;
  display_url: string;
  thumb_url?: string | null;
  caption: string | null;
  stardust_score: number;
  rating_count: number;
}

interface StardustLeaderboardProps {
  albumId: string;
  photos: PhotoItem[];
}

export default function StardustLeaderboard({
  albumId,
  photos,
}: StardustLeaderboardProps) {
  const [todayStar, setTodayStar] = useState<TodayStar | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const load = useCallback(async () => {
    const { data } = await apiFetch<{
      today_star: TodayStar | null;
      leaderboard: LeaderboardEntry[];
    }>(`/api/albums/${albumId}/stardust-leaderboard?limit=10`);
    setTodayStar(data?.today_star ?? null);
    setLeaderboard(data?.leaderboard ?? []);
  }, [albumId]);

  useEffect(() => {
    void load();
  }, [load, photos]);

  if (leaderboard.length === 0 && photos.every((p) => !p.rating_count)) {
    return null;
  }

  return (
    <div className={`mb-8 w-full max-w-lg p-4 ${glassCardStatic}`}>
      <div className="mb-4 flex items-center gap-2">
        <Award className="h-5 w-5 text-warm" strokeWidth={1.5} />
        <h3 className="text-sm font-medium text-fg">星尘排行榜</h3>
      </div>

      {todayStar && (
        <div className="today-star-badge relative mb-4 overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-500/10 to-violet-500/10 p-3">
          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] text-warm">
            <Crown className="h-3 w-3" strokeWidth={2} />
            今日星尘之星
          </div>
          <div className="flex gap-3">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl ring-2 ring-amber-400/40">
              <AlbumImage
                src={photoThumbUrl(todayStar.display_url, todayStar.thumb_url)}
                alt={todayStar.caption ?? "今日之星"}
                fill
                sizePreset="icon"
              />
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <p className="truncate text-sm font-medium text-fg">
                {todayStar.caption ?? "高分回忆"}
              </p>
              <PhotoRatingStars
                score={todayStar.stardust_score}
                count={todayStar.rating_count}
                size="sm"
              />
              <p className="mt-1 text-[10px] text-warm/60">
                指数 {todayStar.stardust_score} · {todayStar.rating_count} 人评星
              </p>
            </div>
          </div>
        </div>
      )}

      {leaderboard.length === 0 ? (
        <p className="text-xs text-fg-subtle">为照片评星，开启星尘排行</p>
      ) : (
        <ol className="space-y-2">
          {leaderboard.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-2"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  entry.rank === 1
                    ? "bg-amber-400/25 text-warm"
                    : entry.rank === 2
                      ? "bg-white/15 text-fg-muted"
                      : entry.rank === 3
                        ? "bg-orange-400/15 text-orange-200/80"
                        : "bg-white/5 text-fg-subtle"
                }`}
              >
                {entry.rank}
              </span>
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                <AlbumImage
                  src={photoThumbUrl(entry.display_url, entry.thumb_url)}
                  alt=""
                  fill
                  sizePreset="icon"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-fg-muted">
                  {entry.caption ?? `照片 #${entry.rank}`}
                </p>
                <PhotoRatingStars
                  score={entry.stardust_score}
                  count={entry.rating_count}
                  size="sm"
                />
              </div>
              <span className="text-xs font-medium text-warm/80">
                {entry.stardust_score}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
