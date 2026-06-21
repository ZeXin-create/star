import { glassCardStatic } from "@/lib/ui";

export default function AlbumCardSkeleton() {
  return (
    <div className={`overflow-hidden p-0 ${glassCardStatic}`}>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/5 sm:aspect-[16/10]">
        <div className="shimmer absolute inset-0" />
      </div>
      <div className="relative space-y-3 p-4">
        <div className="relative h-4 w-2/3 overflow-hidden rounded-full bg-white/5">
          <div className="shimmer absolute inset-0" />
        </div>
        <div className="relative h-3 w-full overflow-hidden rounded-full bg-white/5">
          <div className="shimmer absolute inset-0" />
        </div>
        <div className="relative h-3 w-1/3 overflow-hidden rounded-full bg-white/5">
          <div className="shimmer absolute inset-0" />
        </div>
      </div>
    </div>
  );
}
