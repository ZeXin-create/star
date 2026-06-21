"use client";

import { useCallback, useEffect, useState } from "react";
import {
  GALAXY_DIARY_MAX,
  loadDiaryEntries,
  saveDiaryEntry,
  type GalaxyDiaryEntry,
} from "@/lib/galaxy-diary-storage";
import {
  fetchGalaxyWishes,
  formatWishTime,
  wishToDiaryEntry,
} from "@/lib/galaxy-wish-api";
import { useI18n } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";

interface GalaxyDiaryPanelProps {
  open: boolean;
  onClose: () => void;
  onEntriesChange: (entries: GalaxyDiaryEntry[]) => void;
  embedded?: boolean;
}

function mergeDiaryEntries(
  wishes: GalaxyDiaryEntry[],
  messages: GalaxyDiaryEntry[],
): GalaxyDiaryEntry[] {
  const combined = [...wishes, ...messages];
  combined.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return combined.slice(0, GALAXY_DIARY_MAX);
}

export default function GalaxyDiaryPanel({
  open,
  onClose,
  onEntriesChange,
  embedded = false,
}: GalaxyDiaryPanelProps) {
  const { locale, tr } = useI18n();
  const [entries, setEntries] = useState<GalaxyDiaryEntry[]>([]);
  const [text, setText] = useState("");
  const [nickname, setNickname] = useState("");
  const [loading, setLoading] = useState(false);

  const refreshEntries = useCallback(async () => {
    setLoading(true);
    try {
      const wishes = (await fetchGalaxyWishes(GALAXY_DIARY_MAX)).map(wishToDiaryEntry);
      const messages = loadDiaryEntries().filter((e) => e.kind !== "wish");
      const merged = mergeDiaryEntries(wishes, messages);
      setEntries(merged);
      onEntriesChange(merged);
    } catch {
      const messages = loadDiaryEntries();
      setEntries(messages);
      onEntriesChange(messages);
    } finally {
      setLoading(false);
    }
  }, [onEntriesChange]);

  useEffect(() => {
    if (!open) return;
    void refreshEntries();
  }, [open, refreshEntries]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!text.trim()) return;
      const nextMessages = saveDiaryEntry(text, nickname).map((entry) => ({
        ...entry,
        kind: "message" as const,
      }));
      const wishes = entries.filter((e) => e.kind === "wish");
      const merged = mergeDiaryEntries(wishes, nextMessages);
      setEntries(merged);
      onEntriesChange(merged);
      setText("");
    },
    [text, nickname, entries, onEntriesChange],
  );

  if (!open) return null;

  const wrapperClass = embedded
    ? "w-full"
    : "panel-surface absolute bottom-14 right-3 z-40 w-72 rounded-xl border p-4 shadow-2xl backdrop-blur-md";

  return (
    <div className={wrapperClass}>
      <div className={`mb-3 flex items-center justify-between ${embedded ? "" : ""}`}>
        <h3 className="text-sm font-medium text-accent">{tr("galaxy.diaryTitle")}</h3>
        {!embedded && (
          <button
            type="button"
            onClick={onClose}
            className="text-fg-subtle hover:text-fg-muted"
            aria-label={tr("common.close")}
          >
            ✕
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={tr("galaxy.nicknameOptional")}
          maxLength={16}
          className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs text-fg outline-none focus:border-violet-400/50"
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={tr("galaxy.messagePlaceholder")}
          maxLength={50}
          rows={2}
          className="w-full resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs text-fg outline-none focus:border-violet-400/50"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="w-full rounded-lg bg-violet-600/80 py-1.5 text-xs text-fg transition hover:bg-violet-500 disabled:opacity-40"
        >
          {tr("galaxy.sendMessage")}
        </button>
      </form>

      <ul className="mt-3 max-h-40 space-y-2 overflow-y-auto text-xs">
        {loading && entries.length === 0 && (
          <li className="text-center text-fg-subtle">{tr("common.loading")}</li>
        )}
        {entries.map((entry) => (
          <li
            key={entry.id}
            className={`rounded-lg border px-2 py-1.5 ${
              entry.kind === "wish"
                ? "border-amber-400/20 bg-amber-950/20 text-amber-100/85"
                : "border-[var(--color-border)] bg-[var(--color-surface)] text-fg-muted"
            }`}
          >
            {entry.kind === "wish" ? (
              <>
                <span className="text-warm/90">☄ {entry.nickname}</span>
                <span className="text-fg-subtle">
                  {" "}
                  · {formatWishTime(entry.createdAt, locale)} {tr("galaxy.wishMadeAt")}
                </span>
                <p className="mt-0.5 text-fg-muted">{entry.text}</p>
              </>
            ) : (
              <>
                <span className="text-accent/90">{entry.nickname}</span>
                <span className="text-fg-subtle"> · </span>
                {entry.text}
              </>
            )}
          </li>
        ))}
      </ul>

      <p className="mt-2 text-[10px] text-fg-subtle">
        {formatMessage(tr("galaxy.diaryFooter"), { max: GALAXY_DIARY_MAX })}
      </p>
    </div>
  );
}
