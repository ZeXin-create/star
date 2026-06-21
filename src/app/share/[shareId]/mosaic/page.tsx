"use client";

import { useSearchParams } from "next/navigation";
import { use, useEffect, useState } from "react";
import MosaicPanel from "@/components/mosaic/MosaicPanel";
import ThemeBackground from "@/components/ThemeBackground";
import { apiUrl } from "@/lib/api";
import { pageShell } from "@/lib/ui";

interface ShareMeta {
  name: string;
  mosaic_enabled: boolean;
  share_id: string;
  album_id?: string;
}

export default function ShareMosaicPage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = use(params);
  const searchParams = useSearchParams();
  const showMosaic = searchParams.get("mosaic") === "1";
  const [meta, setMeta] = useState<ShareMeta | null>(null);
  const [albumId, setAlbumId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const shareRes = await fetch(apiUrl(`/api/share/${shareId}`), {
          headers: { Accept: "application/json" },
        });
        if (!shareRes.ok) throw new Error("分享相册不存在");
        const shareJson = (await shareRes.json()) as {
          album: { name: string; mosaic_enabled: boolean; share_id?: string };
        };
        const mosaicRes = await fetch(apiUrl(`/api/share/${shareId}/mosaic`));
        if (!mosaicRes.ok) throw new Error("星空拼图未开启");
        const mosaicJson = (await mosaicRes.json()) as {
          mosaic: { album_id: string; enabled: boolean };
        };
        if (!cancelled) {
          setMeta({
            name: shareJson.album.name,
            mosaic_enabled: mosaicJson.mosaic.enabled,
            share_id: shareId,
          });
          setAlbumId(mosaicJson.mosaic.album_id);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载失败");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  if (!showMosaic) {
    return (
      <div className="relative min-h-screen">
        <ThemeBackground />
        <main className={`relative z-10 ${pageShell} py-20 text-center text-fg-muted`}>
          请通过分享链接的观星入口访问
        </main>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <ThemeBackground />
      <main className={`relative z-10 mx-auto max-w-4xl ${pageShell} pb-16 pt-8`}>
        <h1 className="type-title mb-6 text-center text-fg">共创银河 · 星空拼图</h1>
        {error ? (
          <p className="text-center text-sm text-danger/80">{error}</p>
        ) : meta && albumId ? (
          <MosaicPanel
            albumId={albumId}
            albumName={meta.name}
            shareId={shareId}
            mosaicEnabled={meta.mosaic_enabled}
            shareView
          />
        ) : (
          <p className="text-center text-sm text-fg-subtle">星图加载中…</p>
        )}
      </main>
    </div>
  );
}
