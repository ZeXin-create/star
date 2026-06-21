"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import GalaxyDiaryPanel from "@/components/galaxy/GalaxyDiaryPanel";
import { useT } from "@/components/I18nProvider";
import type { GalaxyDiaryEntry } from "@/lib/galaxy-diary-storage";
import {
  btnGhost,
  btnPrimary,
  btnSecondary,
  glassCardStatic,
  safeBottom,
} from "@/lib/ui";

export type GalaxyInteractionTab = "wish" | "graffiti" | "diary";

interface GalaxyInteractionPanelProps {
  open: boolean;
  tab: GalaxyInteractionTab;
  onOpenChange: (open: boolean) => void;
  onTabChange: (tab: GalaxyInteractionTab) => void;
  graffitiMode: boolean;
  graffitiConnected: boolean;
  onToggleGraffiti: () => void;
  wishDragActive: boolean;
  onWishPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => void;
  disabled: boolean;
  onEntriesChange: (entries: GalaxyDiaryEntry[]) => void;
}

export default function GalaxyInteractionPanel({
  open,
  tab,
  onOpenChange,
  onTabChange,
  graffitiMode,
  graffitiConnected,
  onToggleGraffiti,
  wishDragActive,
  onWishPointerDown,
  disabled,
  onEntriesChange,
}: GalaxyInteractionPanelProps) {
  const t = useT();

  const tabs: { id: GalaxyInteractionTab; label: string; icon: string }[] = [
    { id: "wish", label: t("galaxy.tabWish"), icon: "☄" },
    { id: "graffiti", label: t("galaxy.tabGraffiti"), icon: "✦" },
    { id: "diary", label: t("galaxy.tabDiary"), icon: "📖" },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        className={`offset-bottom-fab absolute left-1/2 z-30 -translate-x-1/2 rounded-full border px-4 py-2 text-xs backdrop-blur-sm transition ${
          open || graffitiMode || wishDragActive
            ? "border-violet-400/50 bg-[var(--color-bg-elevated)]/90 text-accent shadow-lg shadow-violet-500/15"
            : "border-[var(--color-border)] bg-[var(--color-bg-elevated)]/85 text-fg-muted hover:border-violet-400/35 hover:text-accent"
        }`}
      >
        {t("galaxy.interactionToggle")}
      </button>

      {open && (
        <div className="safe-bottom panel-surface absolute inset-x-0 bottom-0 z-[35] max-h-[min(52vh,420px)] overflow-hidden rounded-t-2xl border shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
            <p className="text-sm font-medium text-accent">
              {t("galaxy.interactionTitle")}
            </p>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg px-2 py-1 text-fg-subtle hover:bg-[var(--color-surface)] hover:text-fg-muted"
              aria-label={t("common.close")}
            >
              ✕
            </button>
          </div>

          <div className="flex gap-1 border-b border-[var(--color-border)] px-3 py-2">
            {tabs.map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => onTabChange(tabItem.id)}
                className={`flex-1 rounded-lg px-2 py-2 text-xs transition ${
                  tab === tabItem.id
                    ? "bg-violet-500/20 text-accent"
                    : "text-fg-muted hover:bg-[var(--color-surface)] hover:text-fg-muted"
                }`}
              >
                {tabItem.icon} {tabItem.label}
              </button>
            ))}
          </div>

          <div
            className="overflow-y-auto p-4"
            style={{ maxHeight: "calc(min(52vh, 420px) - 108px)" }}
          >
            {tab === "wish" && (
              <div className={`space-y-3 p-3 ${glassCardStatic}`}>
                <p className="type-body-sm text-fg-muted">{t("galaxy.wishDragHint1")}</p>
                <p className="text-xs text-fg-subtle">{t("galaxy.wishDragHint2")}</p>
                <button
                  type="button"
                  onPointerDown={onWishPointerDown}
                  disabled={disabled}
                  className={`${btnPrimary} w-full !text-sm ${
                    wishDragActive
                      ? "!border-amber-300/60 !bg-amber-950/80 !text-amber-100"
                      : ""
                  }`}
                >
                  {wishDragActive ? t("galaxy.wishDragging") : t("galaxy.wishButton")}
                </button>
              </div>
            )}

            {tab === "graffiti" && (
              <div className={`space-y-3 p-3 ${glassCardStatic}`}>
                <p className="type-body-sm text-fg-muted">{t("galaxy.graffitiTitle")}</p>
                <p className="text-xs text-fg-subtle">{t("galaxy.graffitiShiftHint")}</p>
                <button
                  type="button"
                  onClick={onToggleGraffiti}
                  className={`${graffitiMode ? btnPrimary : btnSecondary} w-full !text-sm`}
                >
                  {graffitiMode ? t("galaxy.graffitiOn") : t("galaxy.graffitiOff")}
                  {!graffitiConnected && " …"}
                </button>
              </div>
            )}

            {tab === "diary" && (
              <GalaxyDiaryPanel
                open
                embedded
                onClose={() => onTabChange("diary")}
                onEntriesChange={onEntriesChange}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
