"use client";

import { useT } from "@/components/I18nProvider";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

interface StarMarkPanelProps {
  marks: StarChainPlanet[];
  onRemove: (id: number) => void;
  onClear: () => void;
}

export default function StarMarkPanel({ marks, onRemove, onClear }: StarMarkPanelProps) {
  const t = useT();
  if (marks.length === 0) return null;

  const handleShare = async () => {
    const text = marks.map((p) => `✦ ${p.nickname}`).join("\n");
    const payload = `${t("galaxy.starMarkPayload")}\n${text}\n\n— Stellar Memories`;
    try {
      if (navigator.share) {
        await navigator.share({ title: t("galaxy.starMarkShareTitle"), text: payload });
      } else {
        await navigator.clipboard.writeText(payload);
        alert(t("galaxy.starMarkCopied"));
      }
    } catch {
      /* user cancelled share */
    }
  };

  return (
    <div className="panel-surface absolute right-3 top-3 z-30 w-52 rounded-xl border p-3 shadow-xl backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-accent">
          {t("galaxy.tempMarks")} {marks.length}
        </span>
        <button
          type="button"
          onClick={onClear}
          className="text-[10px] text-fg-subtle transition hover:text-fg-muted"
        >
          {t("galaxy.clearMarks")}
        </button>
      </div>

      <ul className="max-h-36 space-y-1 overflow-y-auto text-xs text-fg">
        {marks.map((p) => (
          <li
            key={p.id}
            className="flex items-center justify-between gap-2 rounded-md px-1 py-0.5 hover:bg-[var(--color-surface)]"
          >
            <span className="truncate">✦ {p.nickname}</span>
            <button
              type="button"
              onClick={() => onRemove(p.id)}
              className="shrink-0 text-fg-subtle hover:text-red-400"
              aria-label={`${t("galaxy.removeMark")} ${p.nickname}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => void handleShare()}
        className="mt-2 w-full rounded-lg bg-violet-600/80 py-1.5 text-xs text-fg transition hover:bg-violet-500"
      >
        {t("galaxy.shareMarks")}
      </button>
    </div>
  );
}
