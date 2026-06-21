import AlbumCardSkeleton from "@/components/AlbumCardSkeleton";
import { dashboardAlbumGrid, glassCardStatic, pageShell } from "@/lib/ui";

export default function DashboardPageSkeleton() {
  return (
    <div
      className="relative min-h-screen"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div className="flex items-center justify-between px-6 py-5 sm:px-12">
        <div className="relative h-7 w-28 overflow-hidden rounded-full bg-[var(--color-surface)]">
          <div className="shimmer absolute inset-0" />
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="relative h-8 w-16 overflow-hidden rounded-full bg-[var(--color-surface)]"
            >
              <div className="shimmer absolute inset-0" />
            </div>
          ))}
        </div>
      </div>

      <main className={`relative z-10 ${pageShell}`}>
        <div className="relative h-9 w-48 overflow-hidden rounded-full bg-[var(--color-surface)]">
          <div className="shimmer absolute inset-0" />
        </div>
        <div className="relative mt-2 h-4 w-64 overflow-hidden rounded-full bg-[var(--color-surface)]">
          <div className="shimmer absolute inset-0" />
        </div>

        <div className={`mt-8 space-y-3 p-5 ${glassCardStatic}`}>
          <div className="relative h-11 w-full overflow-hidden rounded-xl bg-[var(--color-surface)]">
            <div className="shimmer absolute inset-0" />
          </div>
          <div className="relative h-4 w-40 overflow-hidden rounded-full bg-[var(--color-surface)]">
            <div className="shimmer absolute inset-0" />
          </div>
        </div>

        <div className={`mt-10 ${dashboardAlbumGrid}`}>
          <AlbumCardSkeleton />
          <AlbumCardSkeleton />
          <AlbumCardSkeleton />
        </div>
      </main>
    </div>
  );
}
