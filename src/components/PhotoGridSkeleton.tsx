interface PhotoGridSkeletonProps {
  count?: number;
  className?: string;
}

export default function PhotoGridSkeleton({
  count = 6,
  className = "",
}: PhotoGridSkeletonProps) {
  return (
    <div
      className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${className}`}
      aria-busy="true"
      aria-label="照片加载中"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-white/10 bg-white/5"
        >
          <div className="relative aspect-square overflow-hidden bg-white/5">
            <div className="shimmer absolute inset-0" />
          </div>
          <div className="flex items-center justify-between gap-1 px-2 py-1.5">
            <div className="relative h-2.5 w-1/2 overflow-hidden rounded-full bg-white/5">
              <div className="shimmer absolute inset-0" />
            </div>
            <div className="relative h-3 w-12 overflow-hidden rounded-full bg-white/5">
              <div className="shimmer absolute inset-0" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
