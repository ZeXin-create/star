"use client";

import { Star } from "lucide-react";
import { hapticSuccess } from "@/lib/haptic";
import { playUiClick } from "@/lib/ui-sound";
import RatingStardust, { useRatingStardust } from "@/components/RatingStardust";

interface PhotoRatingStarsProps {
  score: number | null | undefined;
  myRating?: number | null;
  count?: number;
  size?: "sm" | "md";
  interactive?: boolean;
  onRate?: (score: number) => void;
}

export default function PhotoRatingStars({
  score,
  myRating,
  count = 0,
  size = "sm",
  interactive = false,
  onRate,
}: PhotoRatingStarsProps) {
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";
  const display = myRating ?? score;
  const { burst, trigger } = useRatingStardust();

  const handleRate = (e: React.MouseEvent<HTMLButtonElement>, value: number) => {
    if (!interactive || !onRate) return;
    const rect = e.currentTarget.getBoundingClientRect();
    trigger(rect.left + rect.width / 2, rect.top + rect.height / 2);
    hapticSuccess(20);
    playUiClick("ding");
    onRate(value);
  };

  return (
    <>
      <RatingStardust burst={burst} />
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => {
          const filled = display != null && i < Math.round(display);
          return (
            <button
              key={i}
              type="button"
              disabled={!interactive}
              onClick={(e) => handleRate(e, i + 1)}
              className={`icon-hover-play rating-star-btn ${interactive ? "cursor-pointer" : "cursor-default"} transition-[transform,box-shadow,color] duration-200 disabled:pointer-events-none`}
              aria-label={`${i + 1} 星`}
            >
              <Star
                className={`${iconClass} ${
                  filled ? "fill-amber-300 text-warm" : "text-fg-subtle"
                }`}
                strokeWidth={1.5}
              />
            </button>
          );
        })}
        {count > 0 && (
          <span className="type-mono ml-1 text-[10px] text-fg-subtle">
            {score?.toFixed(1) ?? "—"}
          </span>
        )}
      </div>
    </>
  );
}
