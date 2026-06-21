import { glassCardStatic } from "@/lib/ui";

function ShimmerBar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full bg-[var(--color-surface)] ${className}`}
    >
      <div className="shimmer absolute inset-0" />
    </div>
  );
}

export function HomeFeaturesSkeleton() {
  return (
    <div className="mx-auto mt-16 w-full max-w-4xl" aria-hidden>
      {/* Bridge text: match type-body-sm max-w-xl */}
      <ShimmerBar className="mx-auto h-4 w-64" />
      {/* Title: match type-title mb-8 */}
      <ShimmerBar className="mx-auto mt-2 mb-8 h-7 w-40" />
      {/* Match real grid: gap-5 sm:grid-cols-2 */}
      <div className="grid gap-5 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`p-6 ${glassCardStatic}`}>
            <div className="flex gap-4">
              {/* Icon placeholder: h-11 w-11 */}
              <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--color-bg-elevated)]">
                <div className="shimmer h-full w-full rounded-2xl" />
              </div>
              <div className="min-w-0 flex-1">
                {/* Title: type-heading */}
                <ShimmerBar className="h-5 w-24" />
                {/* Description: type-body-sm mt-3 */}
                <ShimmerBar className="mt-3 h-3 w-full" />
                <ShimmerBar className="mt-1.5 h-3 w-4/5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomePricingSkeleton() {
  return (
    <div aria-hidden>
      {/* Title: match type-title mb-8 */}
      <ShimmerBar className="mx-auto h-7 w-36" />
      {/* Match real grid: gap-6 sm:grid-cols-2 */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className={`flex flex-col p-6 ${glassCardStatic}`}>
            {/* Tier title: text-lg font-medium */}
            <ShimmerBar className="h-5 w-20" />
            {/* Price: text-3xl font-semibold */}
            <ShimmerBar className="mt-4 h-8 w-28" />
            {/* Feature list: space-y-3 */}
            <div className="mt-6 flex-1 space-y-3">
              {Array.from({ length: 4 }).map((__, j) => (
                <div key={j} className="flex items-center gap-3">
                  <div className="h-5 w-5 shrink-0 rounded-full bg-[var(--color-surface)]">
                    <div className="shimmer h-full w-full rounded-full" />
                  </div>
                  <ShimmerBar className="h-3 flex-1" />
                </div>
              ))}
            </div>
            {/* Divider + CTA: match border-t pt-6 mt-8, h-10 */}
            <div className="mt-8 border-t border-[var(--color-border)] pt-6">
              <ShimmerBar className="h-10 w-full rounded-[var(--radius-md)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
