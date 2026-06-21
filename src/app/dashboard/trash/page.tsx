"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AlbumCardSkeleton from "@/components/AlbumCardSkeleton";
import { PermanentDeleteAlbumModal } from "@/components/DeleteAlbumModal";
import EmptyState from "@/components/EmptyState";
import ScrollBlurHeader from "@/components/ScrollBlurHeader";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { apiFetch, assetUrl } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { stellarToast } from "@/lib/toast";
import { btnGhost, btnSecondary, glassCardStatic, pageShell } from "@/lib/ui";

interface TrashAlbum {
  id: string;
  name: string;
  cover_photo_url: string | null;
  photo_count: number;
  deleted_at: string;
  days_until_purge: number;
}

export default function TrashPage() {
  const t = useT();
  const { isLoading: authLoading } = useRequireAuth();
  const [albums, setAlbums] = useState<TrashAlbum[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permanentTarget, setPermanentTarget] = useState<TrashAlbum | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const { data, error } = await apiFetch<{ albums: TrashAlbum[] }>("/api/albums/trash");
    if (error) {
      stellarToast.error(error);
      return;
    }
    setAlbums(data?.albums ?? []);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    reload().finally(() => setIsLoading(false));
  }, [authLoading, reload]);

  const handleRestore = async (album: TrashAlbum) => {
    setRestoringId(album.id);
    const { error } = await apiFetch(`/api/albums/${album.id}/restore`, {
      method: "POST",
    });
    setRestoringId(null);
    if (error) {
      stellarToast.error(error);
      return;
    }
    stellarToast.info(formatMessage(t("trash.restored"), { name: album.name }));
    setAlbums((prev) => prev.filter((a) => a.id !== album.id));
  };

  return (
    <div className="relative min-h-screen bg-app pb-16 text-fg">
      <ScrollBlurHeader>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="type-display">{t("trash.title")}</h1>
            <p className="type-caption mt-1">{t("trash.subtitle")}</p>
          </div>
          <Link href="/dashboard" className={btnGhost}>
            {t("trash.backToDashboard")}
          </Link>
        </div>
      </ScrollBlurHeader>

      <main className={`${pageShell} pt-24`}>
        {isLoading ? (
          <div className="space-y-3">
            <AlbumCardSkeleton />
            <AlbumCardSkeleton />
          </div>
        ) : albums.length === 0 ? (
          <EmptyState
            icon="🗑️"
            variant="drift"
            title={t("trash.emptyTitle")}
            description={t("trash.emptyDesc")}
            actionLabel={t("trash.backToDashboard")}
            onAction={() => {
              window.location.href = "/dashboard";
            }}
          />
        ) : (
          <ul className="space-y-3">
            {albums.map((album) => (
              <li
                key={album.id}
                className={`flex flex-wrap items-center gap-4 p-4 ${glassCardStatic}`}
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--color-surface)]">
                  {album.cover_photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={assetUrl(album.cover_photo_url)}
                      alt=""
                      className="h-full w-full object-cover opacity-60"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-fg-subtle">
                      ✦
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-fg">{album.name}</p>
                  <p className="type-caption type-mono">
                    {album.photo_count} {t("trash.photoCount")} · {album.days_until_purge}{" "}
                    {t("trash.purgeIn")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={restoringId === album.id}
                    onClick={() => void handleRestore(album)}
                    className={`${btnSecondary} !py-1.5 !text-xs`}
                  >
                    {restoringId === album.id ? t("trash.restoring") : t("trash.restore")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPermanentTarget(album)}
                    className={`${btnGhost} !py-1.5 !text-xs text-danger`}
                  >
                    {t("trash.permanentDelete")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <PermanentDeleteAlbumModal
        album={permanentTarget}
        onClose={() => setPermanentTarget(null)}
        onDeleted={() => {
          if (permanentTarget) {
            setAlbums((prev) => prev.filter((a) => a.id !== permanentTarget.id));
          }
          setPermanentTarget(null);
        }}
      />
    </div>
  );
}
