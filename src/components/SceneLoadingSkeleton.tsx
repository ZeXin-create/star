interface SceneLoadingSkeletonProps {
  className?: string;
}

export default function SceneLoadingSkeleton({
  className = "h-[min(50vh,480px)]",
}: SceneLoadingSkeletonProps) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] ${className}`}
      aria-busy="true"
    >
      <div className="shimmer absolute inset-0" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="h-16 w-16 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)]/80" />
      </div>
    </div>
  );
}
