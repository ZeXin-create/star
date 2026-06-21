"use client";

interface StarSentencePreviewProps {
  albumName: string;
  starSentence: string;
}

export default function StarSentencePreview({
  albumName,
  starSentence,
}: StarSentencePreviewProps) {
  return (
    <div className="star-preview-book mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="relative h-14 w-10 shrink-0 rounded-sm border border-white/15 bg-gradient-to-br from-indigo-950 to-purple-950 shadow-md">
        <div className="star-preview-page absolute inset-0.5 rounded-sm bg-[#faf8f5] p-1">
          <p className="truncate font-serif text-[6px] leading-tight text-slate-700">
            {starSentence || "星语预览…"}
          </p>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-fg-muted">{albumName}</p>
        <p className="mt-0.5 truncate text-[10px] text-fg-subtle">扉页实时预览</p>
      </div>
    </div>
  );
}
