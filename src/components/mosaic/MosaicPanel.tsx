"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useState } from "react";
import MosaicCanvas from "@/components/mosaic/MosaicCanvas";
import { useT } from "@/components/I18nProvider";
import { useMosaicSession } from "@/hooks/useMosaicSession";
import {
  backfillMosaic,
  exportMosaicImage,
  updateMosaicSettings,
} from "@/lib/mosaic-api";
import { assetUrl } from "@/lib/api";
import { btnGhost, btnPrimary, btnSecondary, glassCardStatic } from "@/lib/ui";
import { stellarToast } from "@/lib/toast";

interface MosaicPanelProps {
  albumId: string;
  albumName: string;
  shareId?: string;
  mosaicEnabled: boolean;
  isOwner?: boolean;
  compact?: boolean;
  shareView?: boolean;
}

export default function MosaicPanel({
  albumId,
  albumName,
  shareId,
  mosaicEnabled,
  isOwner = false,
  compact = false,
  shareView = false,
}: MosaicPanelProps) {
  const t = useT();
  const { mosaic, loading, error, connected, recentCell, reload, setMosaic } =
    useMosaicSession(albumId, {
      shareId: shareView ? shareId : undefined,
      enabled: mosaicEnabled,
    });
  const [busy, setBusy] = useState(false);

  const handleToggle = useCallback(async () => {
    if (!isOwner) return;
    setBusy(true);
    try {
      const next = await updateMosaicSettings(albumId, {
        enabled: !mosaicEnabled,
      });
      setMosaic(next);
      stellarToast.info(next.enabled ? t("mosaic.enabled") : t("mosaic.disabled"));
      if (next.enabled) {
        const filled = await backfillMosaic(albumId);
        setMosaic(filled);
      }
    } catch (e) {
      stellarToast.error(e instanceof Error ? e.message : t("mosaic.opFailed"));
    } finally {
      setBusy(false);
    }
  }, [albumId, isOwner, mosaicEnabled, setMosaic, t]);

  const handleClose = useCallback(async () => {
    if (!isOwner) return;
    setBusy(true);
    try {
      const next = await updateMosaicSettings(albumId, { close: true });
      setMosaic(next);
      stellarToast.info(t("mosaic.frozen"));
    } catch (e) {
      stellarToast.error(e instanceof Error ? e.message : t("mosaic.opFailed"));
    } finally {
      setBusy(false);
    }
  }, [albumId, isOwner, setMosaic, t]);

  const handleExport = useCallback(async () => {
    setBusy(true);
    try {
      const url = await exportMosaicImage(albumId);
      stellarToast.info(t("mosaic.exportSuccess"));
      window.open(url, "_blank", "noopener,noreferrer");
      await reload();
    } catch (e) {
      stellarToast.error(e instanceof Error ? e.message : t("mosaic.exportFailed"));
    } finally {
      setBusy(false);
    }
  }, [albumId, reload, t]);

  if (!mosaicEnabled && !isOwner) return null;

  const filled = mosaic?.filled_count ?? 0;
  const total = mosaic?.cell_count ?? 4096;
  const pct = Math.round((mosaic?.fill_ratio ?? 0) * 100);
  const pixelSize = compact ? 6 : 8;

  return (
    <section className={`w-full ${glassCardStatic} p-4 sm:p-6`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="type-body-sm text-accent/80">{t("mosaic.label")}</p>
          <h2 className="type-heading mt-1 text-fg">{albumName}</h2>
          <p className="type-caption mt-1 text-fg-subtle">{t("mosaic.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mosaicEnabled && (
            <span
              className={`rounded-full px-2.5 py-1 text-xs ${
                connected
                  ? "bg-emerald-500/15 text-emerald-200"
                  : "bg-[var(--color-surface)] text-fg-muted"
              }`}
            >
              {connected ? t("mosaic.liveSync") : t("mosaic.connecting")}
            </span>
          )}
          {isOwner && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleToggle()}
              className={`${btnSecondary} !text-xs`}
            >
              {mosaicEnabled ? t("mosaic.toggleOff") : t("mosaic.toggleOn")}
            </button>
          )}
        </div>
      </div>

      {!mosaicEnabled ? (
        <p className="text-sm text-fg-muted">{t("mosaic.hint")}</p>
      ) : loading && !mosaic ? (
        <div className="flex h-48 items-center justify-center text-sm text-fg-subtle">
          {t("mosaic.loading")}
        </div>
      ) : error ? (
        <div className="text-sm text-danger/80">{error}</div>
      ) : mosaic ? (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-fg-muted">
            <span>
              {t("mosaic.litCount")} <strong className="text-warm">{filled}</strong> /{" "}
              {total} {t("mosaic.starsUnit")}
            </span>
            <span className="type-mono text-xs">{pct}%</span>
            {!mosaic.open && (
              <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-xs text-accent">
                {t("mosaic.frozenBadge")}
              </span>
            )}
          </div>

          <div className="flex flex-col items-center gap-4 lg:flex-row lg:items-start">
            <MosaicCanvas
              gridSize={mosaic.grid_size}
              cells={mosaic.cells}
              recentCell={recentCell}
              pixelSize={pixelSize}
            />
            <div className="flex w-full max-w-xs flex-col gap-3">
              {mosaic.image_url && (
                <div className="overflow-hidden rounded-xl border border-[var(--color-border)]">
                  <Image
                    src={assetUrl(mosaic.image_url)}
                    alt={t("mosaic.previewAlt")}
                    width={256}
                    height={256}
                    unoptimized
                    className="h-auto w-full"
                  />
                </div>
              )}
              <p className="text-xs leading-relaxed text-fg-subtle">{t("mosaic.desc")}</p>
              <div className="flex flex-wrap gap-2">
                {!compact && (
                  <Link href={`/mosaic/${albumId}`} className={`${btnPrimary} !text-xs`}>
                    {t("mosaic.fullscreen")}
                  </Link>
                )}
                {isOwner && mosaic.open && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleClose()}
                    className={`${btnGhost} !text-xs`}
                  >
                    {t("mosaic.freeze")}
                  </button>
                )}
                {filled > 0 && isOwner && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleExport()}
                    className={`${btnSecondary} !text-xs`}
                  >
                    {t("mosaic.export")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
