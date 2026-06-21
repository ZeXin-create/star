interface ListPageSkeletonProps {
  variant?: "diary" | "capsule";
  className?: string;
}

export default function ListPageSkeleton({
  variant = "diary",
  className = "",
}: ListPageSkeletonProps) {
  if (variant === "capsule") {
    return (
      <ul className={`space-y-3 ${className}`} aria-busy="true" aria-label="加载中">
        {Array.from({ length: 3 }).map((_, i) => (
          <li
            key={i}
            className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <div className="relative h-4 w-2/3 overflow-hidden rounded-full bg-white/5">
              <div className="shimmer absolute inset-0" />
            </div>
            <div className="relative mt-3 h-3 w-1/3 overflow-hidden rounded-full bg-white/5">
              <div className="shimmer absolute inset-0" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ol
      className={`relative border-l border-violet-500/20 pl-6 ${className}`}
      aria-busy="true"
      aria-label="加载中"
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <li key={i} className="relative mb-10">
          <span className="absolute -left-[1.65rem] top-1 h-3 w-3 rounded-full bg-white/10 ring-4 ring-[var(--color-bg)]" />
          <div className="relative h-3 w-24 overflow-hidden rounded-full bg-white/5">
            <div className="shimmer absolute inset-0" />
          </div>
          <div className="relative mt-2 h-5 w-2/3 overflow-hidden rounded-full bg-white/5">
            <div className="shimmer absolute inset-0" />
          </div>
          <div className="relative mt-3 h-3 w-full overflow-hidden rounded-full bg-white/5">
            <div className="shimmer absolute inset-0" />
          </div>
        </li>
      ))}
    </ol>
  );
}
