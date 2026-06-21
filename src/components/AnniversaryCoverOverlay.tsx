"use client";

interface AnniversaryCoverOverlayProps {
  visible: boolean;
}

export default function AnniversaryCoverOverlay({
  visible,
}: AnniversaryCoverOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className="anniversary-cover-overlay pointer-events-none absolute inset-x-0 top-[12%] z-30 flex justify-center sm:top-[10%]"
      aria-hidden
    >
      <p className="anniversary-gold-foil font-serif text-lg tracking-wide sm:text-2xl">
        Happy Anniversary
      </p>
    </div>
  );
}
