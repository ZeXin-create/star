"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useState } from "react";
import type { AlbumDetail, PhotoItem } from "@/lib/api";
import MoonlightBoxOverlay from "@/components/MoonlightBoxOverlay";
import TimeCapsuleQuickSeal from "@/components/TimeCapsuleQuickSeal";
import ImmersiveGyroShell from "@/components/ImmersiveGyroShell";
import { pickWeightedRandomPhoto } from "@/lib/moonlight-box";
import { btnGhost, btnPrimary, glassCardStatic } from "@/lib/ui";
import { playUiClick } from "@/lib/ui-sound";
import SceneLoadingSkeleton from "@/components/SceneLoadingSkeleton";
import { useI18n } from "@/components/I18nProvider";
import { stellarToast } from "@/lib/toast";

const AlbumMemoryPlanet = dynamic(() => import("@/components/AlbumMemoryPlanet"), {
  ssr: false,
  loading: () => <SceneLoadingSkeleton />,
});

const MemoryRiverScene = dynamic(() => import("@/components/MemoryRiverScene"), {
  ssr: false,
  loading: () => <SceneLoadingSkeleton />,
});

export type TimeMachineMode = "menu" | "moonlight" | "planet" | "river" | "capsule";

interface TimeMachineHubProps {
  album: AlbumDetail;
  photos: PhotoItem[];
  open: boolean;
  onClose: () => void;
}

export default function TimeMachineHub({
  album,
  photos,
  open,
  onClose,
}: TimeMachineHubProps) {
  const { tr } = useI18n();
  const [mode, setMode] = useState<TimeMachineMode>("menu");
  const [moonlightPhoto, setMoonlightPhoto] = useState<PhotoItem | null>(null);

  const openMoonlight = useCallback(() => {
    const pick = pickWeightedRandomPhoto(photos);
    if (!pick) {
      stellarToast.info(tr("album.moonlightEmpty"));
      return;
    }
    playUiClick("soft");
    setMoonlightPhoto(pick);
    setMode("moonlight");
  }, [photos, tr]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm sm:items-center">
      <div className="panel-surface flex max-h-[min(90vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-accent/70">
              {tr("timeMachine.label")}
            </p>
            <h2 className="type-heading text-fg">{tr("timeMachine.title")}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode("menu");
              onClose();
            }}
            className="rounded-lg px-2 py-1 text-fg-subtle hover:bg-[var(--color-surface)]"
            aria-label={tr("common.close")}
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {mode === "menu" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={openMoonlight}
                disabled={photos.length === 0}
                className={`${glassCardStatic} p-4 text-left transition hover:border-amber-400/30 disabled:opacity-40`}
              >
                <span className="text-2xl">🌙</span>
                <p className="mt-2 text-sm font-medium text-fg">
                  {tr("timeMachine.moonlightTitle")}
                </p>
                <p className="mt-1 text-xs text-fg-subtle">
                  {tr("timeMachine.moonlightDesc")}
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick("soft");
                  setMode("planet");
                }}
                disabled={photos.length === 0}
                className={`${glassCardStatic} p-4 text-left transition hover:border-violet-400/30 disabled:opacity-40`}
              >
                <span className="text-2xl">🪐</span>
                <p className="mt-2 text-sm font-medium text-fg">
                  {tr("timeMachine.planetTitle")}
                </p>
                <p className="mt-1 text-xs text-fg-subtle">
                  {tr("timeMachine.planetDesc")}
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick("soft");
                  setMode("river");
                }}
                disabled={photos.length === 0}
                className={`${glassCardStatic} p-4 text-left transition hover:border-cyan-400/30 disabled:opacity-40`}
              >
                <span className="text-2xl">🌊</span>
                <p className="mt-2 text-sm font-medium text-fg">
                  {tr("timeMachine.riverTitle")}
                </p>
                <p className="mt-1 text-xs text-fg-subtle">
                  {tr("timeMachine.riverDesc")}
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick("soft");
                  setMode("capsule");
                }}
                className={`${glassCardStatic} p-4 text-left transition hover:border-violet-400/30`}
              >
                <span className="text-2xl">💊</span>
                <p className="mt-2 text-sm font-medium text-fg">
                  {tr("timeMachine.capsuleTitle")}
                </p>
                <p className="mt-1 text-xs text-fg-subtle">
                  {tr("timeMachine.capsuleDesc")}
                </p>
              </button>
            </div>
          )}

          {mode !== "menu" && (
            <button
              type="button"
              onClick={() => setMode("menu")}
              className={`${btnGhost} mb-4 !text-xs`}
            >
              {tr("timeMachine.backToMenu")}
            </button>
          )}

          {mode === "planet" && photos.length > 0 && (
            <ImmersiveGyroShell label={tr("timeMachine.planetTitle")}>
              <AlbumMemoryPlanet photos={photos} />
            </ImmersiveGyroShell>
          )}

          {mode === "river" && photos.length > 0 && (
            <ImmersiveGyroShell label={tr("timeMachine.riverTitle")}>
              <MemoryRiverScene photos={photos} className="!h-[min(50vh,480px)]" />
            </ImmersiveGyroShell>
          )}

          {mode === "capsule" && (
            <TimeCapsuleQuickSeal albumId={album.id} albumName={album.name} />
          )}
        </div>

        <div className="border-t border-[var(--color-border)] px-5 py-3 text-center">
          <Link href={`/album/${album.id}/time`} className={`${btnPrimary} !text-xs`}>
            {tr("timeMachine.fullscreenLink")}
          </Link>
        </div>
      </div>

      <MoonlightBoxOverlay
        photo={moonlightPhoto}
        onClose={() => {
          setMoonlightPhoto(null);
          setMode("menu");
        }}
      />
    </div>
  );
}
