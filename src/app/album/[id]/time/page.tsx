"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { use, useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import ThemeBackground from "@/components/ThemeBackground";
import MoonlightBoxOverlay from "@/components/MoonlightBoxOverlay";
import TimeCapsuleQuickSeal from "@/components/TimeCapsuleQuickSeal";
import ImmersiveGyroShell from "@/components/ImmersiveGyroShell";
import { apiFetch, type AlbumDetail, type PhotoItem } from "@/lib/api";
import { pickWeightedRandomPhoto } from "@/lib/moonlight-box";
import { useI18n } from "@/components/I18nProvider";
import { btnGhost, glassCardStatic, pageShell } from "@/lib/ui";
import { playUiClick } from "@/lib/ui-sound";
import { stellarToast } from "@/lib/toast";

const AlbumMemoryPlanet = dynamic(() => import("@/components/AlbumMemoryPlanet"), {
  ssr: false,
});
const MemoryRiverScene = dynamic(() => import("@/components/MemoryRiverScene"), {
  ssr: false,
});

type TimeMode = "menu" | "moonlight" | "planet" | "river" | "capsule";

export default function AlbumTimePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isLoading: authLoading } = useRequireAuth();
  const { tr } = useI18n();
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [mode, setMode] = useState<TimeMode>("menu");
  const [moonlightPhoto, setMoonlightPhoto] = useState<PhotoItem | null>(null);

  useEffect(() => {
    if (authLoading) return;
    void (async () => {
      const [a, p] = await Promise.all([
        apiFetch<{ album: AlbumDetail }>(`/api/albums/${id}`),
        apiFetch<{ photos: PhotoItem[] }>(`/api/albums/${id}/photos`),
      ]);
      setAlbum(a.data?.album ?? null);
      setPhotos(p.data?.photos ?? []);
    })();
  }, [id, authLoading]);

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

  return (
    <div className="relative min-h-screen">
      <ThemeBackground theme={album?.theme_type} />
      <main className={`relative z-10 mx-auto max-w-4xl ${pageShell} pb-16 pt-6`}>
        <Link href={`/album/${id}`} className="text-sm text-accent/80 hover:text-accent">
          ← 返回相册
        </Link>
        <h1 className="type-title mb-2 mt-4 text-center text-fg">时光漫游</h1>
        <p className="mb-8 text-center text-sm text-fg-subtle">
          在回忆、时间与未来之间穿梭
        </p>

        {mode === "menu" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                id: "moonlight" as const,
                icon: "🌙",
                title: "月光宝盒",
                desc: "随机回忆",
              },
              {
                id: "planet" as const,
                icon: "🪐",
                title: "记忆星球",
                desc: "3D 照片星球",
              },
              { id: "river" as const, icon: "🌊", title: "记忆长河", desc: "时间轴漂流" },
              {
                id: "capsule" as const,
                icon: "💊",
                title: "写给未来",
                desc: "封存时间胶囊",
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playUiClick("soft");
                  if (item.id === "moonlight") openMoonlight();
                  else setMode(item.id);
                }}
                disabled={item.id !== "capsule" && photos.length === 0}
                className={`${glassCardStatic} p-5 text-left transition hover:border-violet-400/30 disabled:opacity-40`}
              >
                <span className="text-3xl">{item.icon}</span>
                <p className="mt-2 text-base font-medium text-fg">{item.title}</p>
                <p className="text-xs text-fg-subtle">{item.desc}</p>
              </button>
            ))}
          </div>
        )}

        {mode !== "menu" && (
          <button
            type="button"
            onClick={() => setMode("menu")}
            className={`${btnGhost} mb-4`}
          >
            ← 时光机主页
          </button>
        )}

        {mode === "planet" && photos.length > 0 && (
          <ImmersiveGyroShell label="记忆星球">
            <AlbumMemoryPlanet photos={photos} />
          </ImmersiveGyroShell>
        )}

        {mode === "river" && photos.length > 0 && (
          <ImmersiveGyroShell label="记忆长河">
            <MemoryRiverScene photos={photos} />
          </ImmersiveGyroShell>
        )}

        {mode === "capsule" && album && (
          <TimeCapsuleQuickSeal albumId={album.id} albumName={album.name} />
        )}
      </main>

      <MoonlightBoxOverlay
        photo={moonlightPhoto}
        onClose={() => setMoonlightPhoto(null)}
      />
    </div>
  );
}
