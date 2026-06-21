"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import ScrollBlurHeader from "@/components/ScrollBlurHeader";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { ThemeModeToggle } from "@/components/ThemeModeProvider";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  clearOfflineAlbumCache,
  estimateOfflineStorageBytes,
  formatBytes,
  listCachedAlbumBundles,
  type CachedAlbumBundle,
} from "@/lib/offline-album-cache";
import {
  detectGraphicsTier,
  getEffectiveGraphicsTier,
  type GraphicsTier,
} from "@/lib/device";
import { setGraphicsTierOverride } from "@/lib/graphics-prefs";
import { stellarToast } from "@/lib/toast";
import { btnGhost, btnSecondary, glassCardStatic, pageShell } from "@/lib/ui";

type TierChoice = GraphicsTier | "auto";

export default function SettingsPage() {
  const t = useT();
  const { isLoading: authLoading } = useRequireAuth();
  const [usageBytes, setUsageBytes] = useState(0);
  const [bundles, setBundles] = useState<CachedAlbumBundle[]>([]);
  const [tierChoice, setTierChoice] = useState<TierChoice>("auto");
  const [detectedTier, setDetectedTier] = useState<GraphicsTier>("high");
  const [clearing, setClearing] = useState(false);

  const refresh = useCallback(async () => {
    const [usage, cached] = await Promise.all([
      estimateOfflineStorageBytes(),
      listCachedAlbumBundles(),
    ]);
    setUsageBytes(usage);
    setBundles(cached);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    setDetectedTier(detectGraphicsTier());
    const override = getEffectiveGraphicsTier();
    const stored = localStorage.getItem("stellar-graphics-tier");
    setTierChoice(
      stored === "high" || stored === "medium" || stored === "low" ? stored : "auto",
    );
    void refresh();
  }, [authLoading, refresh]);

  const handleTierChange = (value: TierChoice) => {
    setTierChoice(value);
    setGraphicsTierOverride(value);
    stellarToast.info(t("settings.graphicsSaved"));
  };

  const handleClearAll = async () => {
    if (!window.confirm(t("settings.clearConfirm"))) return;
    setClearing(true);
    await clearOfflineAlbumCache();
    if (typeof caches !== "undefined") {
      await caches.delete("stellar-memories-v2");
    }
    await refresh();
    setClearing(false);
    stellarToast.info(t("settings.cleared"));
  };

  if (authLoading) {
    return (
      <div className={`mx-auto max-w-lg ${pageShell} py-20 text-center text-fg-muted`}>
        {t("common.loading")}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-app">
      <ScrollBlurHeader className="flex items-center justify-between px-6 py-5 sm:px-12">
        <Link href="/dashboard" className={`${btnGhost} text-sm`}>
          {t("common.back")}
        </Link>
        <div className="flex items-center gap-2">
          <ThemeModeToggle />
          <LocaleSwitcher />
        </div>
      </ScrollBlurHeader>

      <main className={`mx-auto max-w-lg ${pageShell} pb-20 pt-4`}>
        <h1 className="type-title mb-6 text-fg">{t("settings.title")}</h1>

        <section className={`mb-6 p-5 ${glassCardStatic}`}>
          <h2 className="mb-1 text-sm font-medium text-fg">
            {t("settings.storageTitle")}
          </h2>
          <p className="mb-4 text-xs text-fg-subtle">{t("settings.storageDesc")}</p>
          <p className="mb-3 text-2xl font-semibold text-fg">{formatBytes(usageBytes)}</p>
          <ul className="mb-4 space-y-2">
            {bundles.length === 0 ? (
              <li className="text-xs text-fg-muted">{t("settings.noOfflineAlbums")}</li>
            ) : (
              bundles.map((b) => (
                <li
                  key={b.albumId}
                  className="flex items-center justify-between rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs"
                >
                  <span className="truncate text-fg">{b.album.name}</span>
                  <span className="shrink-0 text-fg-subtle">
                    {b.pinned ? t("settings.pinned") : t("settings.cached")}
                  </span>
                </li>
              ))
            )}
          </ul>
          <button
            type="button"
            onClick={() => void handleClearAll()}
            disabled={clearing}
            className={`${btnSecondary} inline-flex items-center gap-2 !text-xs`}
          >
            <Trash2 className="h-4 w-4" />
            {clearing ? t("common.loading") : t("settings.clearCache")}
          </button>
        </section>

        <section className={`p-5 ${glassCardStatic}`}>
          <h2 className="mb-1 text-sm font-medium text-fg">
            {t("settings.graphicsTitle")}
          </h2>
          <p className="mb-4 text-xs text-fg-subtle">
            {formatMessage(t("settings.graphicsDesc"), { tier: detectedTier })}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["auto", "low", "medium", "high"] as TierChoice[]).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => handleTierChange(tier)}
                className={`rounded-xl border px-3 py-2 text-xs transition ${
                  tierChoice === tier
                    ? "border-accent/40 bg-accent/10 text-accent"
                    : "border-[var(--color-border)] text-fg-muted hover:border-[var(--color-border-strong)]"
                }`}
              >
                {t(`settings.tier.${tier}`)}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-fg-subtle">
            {formatMessage(t("settings.graphicsActive"), {
              tier: getEffectiveGraphicsTier(),
            })}
          </p>
        </section>
      </main>
    </div>
  );
}
