"use client";

import { useEffect, useState } from "react";
import AlbumImage from "@/components/AlbumImage";
import PhotoRatingStars from "@/components/PhotoRatingStars";
import { apiFetch, type PhotoItem } from "@/lib/api";
import { glassCardStatic } from "@/lib/ui";

interface FeaturedPhoto {
  id: string;
  display_url: string;
  caption: string | null;
  stardust_score: number;
  rating_count: number;
}

interface FeaturedMemoriesPanelProps {
  albumId: string;
  photos: PhotoItem[];
}

export default function FeaturedMemoriesPanel({
  albumId,
  photos,
}: FeaturedMemoriesPanelProps) {
  const [featured, setFeatured] = useState<FeaturedPhoto[]>([]);

  useEffect(() => {
    apiFetch<{ photos: FeaturedPhoto[] }>(
      `/api/albums/${albumId}/featured-photos?min_score=4&limit=6`,
    ).then(({ data }) => {
      setFeatured(data?.photos ?? []);
    });
  }, [albumId, photos]);

  if (featured.length === 0 && photos.every((p) => !p.rating_count)) {
    return null;
  }

  return (
    <div className={`mb-8 w-full max-w-lg p-4 ${glassCardStatic}`}>
      <h3 className="mb-1 text-sm font-medium text-fg">精选回忆</h3>
      <p className="mb-4 text-xs text-fg-subtle">星尘指数 ≥ 4.0 的照片自动入选</p>
      {featured.length === 0 ? (
        <p className="text-xs text-fg-subtle">为照片打分，高分回忆将出现在这里</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {featured.map((photo) => (
            <div
              key={photo.id}
              className="overflow-hidden rounded-xl border border-amber-400/20"
            >
              <div className="relative aspect-square">
                <AlbumImage
                  src={photo.display_url}
                  alt={photo.caption ?? "精选"}
                  fill
                  sizes="120px"
                />
              </div>
              <div className="px-1.5 py-1">
                <PhotoRatingStars
                  score={photo.stardust_score}
                  count={photo.rating_count}
                  size="sm"
                />
              </div>
            </div>
          ))}
        </div>
      )}
      {photos.length > 0 && (
        <p className="mt-3 text-[10px] text-fg-subtle">
          在照片网格中为每张照片评星，累计高分将推荐至精选集
        </p>
      )}
    </div>
  );
}
