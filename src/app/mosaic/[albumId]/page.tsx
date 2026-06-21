"use client";

import Link from "next/link";
import { use } from "react";
import MosaicPanel from "@/components/mosaic/MosaicPanel";
import ThemeBackground from "@/components/ThemeBackground";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch, type AlbumDetail } from "@/lib/api";
import { useEffect, useState } from "react";
import { pageShell } from "@/lib/ui";

export default function MosaicPage({ params }: { params: Promise<{ albumId: string }> }) {
  const { albumId } = use(params);
  const { isLoading: authLoading } = useRequireAuth();
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data } = await apiFetch<{ album: AlbumDetail }>(`/api/albums/${albumId}`);
      if (!cancelled) {
        setAlbum(data?.album ?? null);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [albumId, authLoading]);

  return (
    <div className="relative min-h-screen">
      <ThemeBackground />
      <main className={`relative z-10 mx-auto max-w-4xl ${pageShell} pb-16 pt-6`}>
        <Link
          href={`/album/${albumId}`}
          className="text-sm text-accent/80 transition hover:text-accent"
        >
          ← 返回相册
        </Link>
        <h1 className="type-title mb-6 mt-4 text-center text-fg">星空拼图</h1>
        {loading ? (
          <p className="text-center text-sm text-fg-subtle">加载中…</p>
        ) : album ? (
          <MosaicPanel
            albumId={albumId}
            albumName={album.name}
            shareId={album.share_id}
            mosaicEnabled={album.mosaic_enabled ?? false}
            isOwner={album.is_owner}
          />
        ) : (
          <p className="text-center text-sm text-danger/80">相册不存在或无权访问</p>
        )}
        {album?.is_public && (
          <p className="mt-6 text-center text-xs text-fg-subtle">
            公开分享：
            <Link
              href={`/share/${album.share_id}?mosaic=1`}
              className="ml-1 text-accent hover:underline"
            >
              访客观星入口
            </Link>
          </p>
        )}
      </main>
    </div>
  );
}
