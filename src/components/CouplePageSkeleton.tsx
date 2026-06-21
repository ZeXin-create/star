import { glassCardStatic, pageShell } from "@/lib/ui";

export default function CouplePageSkeleton() {
  return (
    <div
      className={`relative z-10 mx-auto max-w-3xl ${pageShell} pb-16 pt-6`}
      aria-busy="true"
    >
      <div className={`space-y-4 p-6 ${glassCardStatic}`}>
        <div className="relative h-6 w-40 overflow-hidden rounded-full bg-[var(--color-surface)]">
          <div className="shimmer absolute inset-0" />
        </div>
        <div className="relative h-4 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
          <div className="shimmer absolute inset-0" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="relative h-24 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            >
              <div className="shimmer absolute inset-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
