"use client";

import { useCallback, useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import {
  type CompanionActivity,
  type StarCompanionState,
  fetchStarCompanion,
  recordCompanionActivity,
  warmthLabel,
} from "@/lib/star-companion-api";

interface StarCompanionWidgetProps {
  albumId: string;
  hasPartner: boolean;
  compact?: boolean;
  className?: string;
}

export default function StarCompanionWidget({
  albumId,
  hasPartner,
  compact = false,
  className = "",
}: StarCompanionWidgetProps) {
  const t = useT();
  const [state, setState] = useState<StarCompanionState | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!hasPartner) {
      setState(null);
      setLoading(false);
      return;
    }
    const data = await fetchStarCompanion(albumId);
    setState(data);
    setLoading(false);
  }, [albumId, hasPartner]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!hasPartner) return;
    void recordCompanionActivity(albumId, "open").then((next) => {
      if (next) setState(next);
    });
  }, [albumId, hasPartner]);

  const report = useCallback(
    async (activity: CompanionActivity) => {
      const next = await recordCompanionActivity(albumId, activity);
      if (next) setState(next);
    },
    [albumId],
  );

  if (!hasPartner || loading || !state) return null;

  const warmth = state.warmth;
  const label = warmthLabel(warmth);
  const flameScale = 0.6 + (warmth / 100) * 0.6;

  const tasks = [
    {
      key: "open",
      done: state.today_open_both,
      mine: state.my_open,
      partner: state.partner_open,
    },
    {
      key: "listen",
      done: state.today_listen_both,
      mine: state.my_listen,
      partner: state.partner_listen,
    },
    {
      key: "pages",
      done: state.today_pages_both,
      mine: state.my_pages,
      partner: state.partner_pages,
    },
  ] as const;

  if (compact) {
    return (
      <div
        className={`flex items-center gap-2 rounded-full border border-orange-400/25 bg-orange-950/20 px-3 py-1.5 ${className}`}
        title={t("companion.hint")}
      >
        <span
          className="inline-block text-lg transition-transform"
          style={{
            transform: `scale(${flameScale})`,
            filter: `brightness(${0.8 + warmth / 200})`,
          }}
          aria-hidden
        >
          🔥
        </span>
        <span className="text-xs text-orange-100/90">
          {label} · {warmth}%
        </span>
        {state.streak_days > 0 && (
          <span className="text-[10px] text-fg-subtle">
            {formatMessage(t("companion.streak"), { days: state.streak_days })}
          </span>
        )}
      </div>
    );
  }

  return (
    <section
      className={`rounded-2xl border border-orange-400/20 bg-gradient-to-br from-orange-950/30 to-rose-950/20 p-4 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="text-3xl transition-transform"
            style={{ transform: `scale(${flameScale})` }}
            aria-hidden
          >
            🔥
          </span>
          <div>
            <p className="text-xs uppercase tracking-widest text-orange-300/70">
              {t("companion.title")}
            </p>
            <p className="text-sm text-fg">
              {label} · {warmth}%
              {state.streak_days > 0 && (
                <span className="ml-2 text-xs text-fg-subtle">
                  {formatMessage(t("companion.streak"), { days: state.streak_days })}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <p className="mb-3 text-xs text-fg-muted">{t("companion.hint")}</p>

      <ul className="space-y-2">
        {tasks.map((task) => (
          <li
            key={task.key}
            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
              task.done
                ? "border-emerald-400/30 bg-emerald-950/20 text-emerald-100/90"
                : "border-[var(--color-border)] bg-[var(--color-surface)] text-fg-muted"
            }`}
          >
            <span>{t(`companion.task.${task.key}`)}</span>
            <span className="text-[10px]">
              {task.mine ? "✓" : "○"} / {task.partner ? "✓" : "○"}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/30">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-400 transition-all duration-500"
          style={{ width: `${warmth}%` }}
        />
      </div>
    </section>
  );
}

export { recordCompanionActivity as reportCompanionActivity };
