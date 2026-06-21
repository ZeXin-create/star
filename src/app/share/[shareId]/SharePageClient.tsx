"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { assetUrl, apiUrl, getShareUrl } from "@/lib/api";
import ThemeBackground from "@/components/ThemeBackground";
import Book3D, { type BookPage } from "@/components/Book3D";
import CopyLinkButton from "@/components/CopyLinkButton";
import BgmPlayer from "@/components/BgmPlayer";
import VisitorStarButton from "@/components/VisitorStarButton";
import { buildShareCopyText } from "@/lib/share-copy";
import { useI18n, useT } from "@/components/I18nProvider";
import { stellarToast } from "@/lib/toast";
import ShareBookLoader from "@/components/ShareBookLoader";
import SharePhotoRatings from "@/components/SharePhotoRatings";
import ReadAloudControls from "@/components/ReadAloudControls";
import PullToRefresh from "@/components/PullToRefresh";
import { spreadIndexFromPageIndex } from "@/lib/book-spreads";
import { getVisitorKey } from "@/lib/visitor";
import {
  getLastReadSpread,
  parsePageHash,
  saveLastReadSpread,
} from "@/lib/visitor-read-position";
import { btnSecondary, pageShell } from "@/lib/ui";
import { fetchShareConstellation, type ConstellationData } from "@/lib/constellation";
import CoupleConstellationModal from "@/components/CoupleConstellationModal";

interface SharedAlbum {
  name: string;
  star_sentence: string | null;
  cover_photo_url: string | null;
  theme_type: string;
  bgm_url: string | null;
  view_count: number;
  owner_nickname?: string | null;
  has_constellation?: boolean;
  mosaic_enabled?: boolean;
}

interface PhotoItem {
  id: string;
  display_url: string;
  caption: string | null;
  stardust_score?: number | null;
  rating_count?: number;
  my_rating?: number | null;
}

export default function SharePageClient({ shareId }: { shareId: string }) {
  const { locale } = useI18n();
  const t = useT();
  const visitorKey = useMemo(() => getVisitorKey(), []);
  const [album, setAlbum] = useState<SharedAlbum | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [initialSpread, setInitialSpread] = useState<number | null>(null);
  const [constellation, setConstellation] = useState<ConstellationData | null>(null);
  const [showConstellation, setShowConstellation] = useState(false);

  const reloadShare = useCallback(async () => {
    const res = await fetch(apiUrl(`/api/share/${shareId}?track=false`));
    if (!res.ok) return;
    const data = await res.json();
    setAlbum(data.album);
    setPhotos(data.photos ?? []);
    if (data.album.has_constellation) {
      void fetchShareConstellation(shareId).then(setConstellation);
    }
  }, [shareId]);

  useEffect(() => {
    fetch(apiUrl(`/api/share/${shareId}`))
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = await res.json();
        setAlbum(data.album);
        setPhotos(data.photos ?? []);
        if (data.album.has_constellation) {
          void fetchShareConstellation(shareId).then(setConstellation);
        } else {
          setConstellation(null);
        }
      })
      .finally(() => setIsLoading(false));
  }, [shareId]);

  const bookPages: BookPage[] = useMemo(
    () =>
      album
        ? [
            {
              id: "cover",
              isCover: true,
              title: album.name,
              caption: album.star_sentence ?? undefined,
              imageUrl: album.cover_photo_url
                ? assetUrl(album.cover_photo_url)
                : undefined,
            },
            ...(constellation
              ? [
                  {
                    id: "constellation-flyleaf",
                    isConstellationFlyleaf: true,
                    constellation,
                    title: constellation.title,
                  },
                ]
              : []),
            ...photos.map((p) => ({
              id: p.id,
              imageUrl: assetUrl(p.display_url),
              caption: p.caption ?? undefined,
            })),
          ]
        : [],
    [album, photos, constellation],
  );

  useEffect(() => {
    if (bookPages.length === 0) return;

    const hashPage = parsePageHash();
    if (hashPage != null) {
      setInitialSpread(spreadIndexFromPageIndex(bookPages, hashPage));
      return;
    }

    const saved = getLastReadSpread(shareId, visitorKey);
    setInitialSpread(saved ?? 0);
  }, [bookPages, shareId, visitorKey]);

  const handleSpreadChange = useCallback(
    (spreadIndex: number) => {
      saveLastReadSpread(shareId, visitorKey, spreadIndex);
    },
    [shareId, visitorKey],
  );

  const shareUrl = getShareUrl(shareId);

  const handleSharePage = useCallback(
    async (pageIndex: number) => {
      if (!album) return;
      try {
        const text = buildShareCopyText(shareId, album.name, locale, pageIndex);
        await navigator.clipboard.writeText(text);
        stellarToast.linkCopied();
      } catch {
        stellarToast.error(t("share.copyFailed"));
      }
    },
    [shareId, album, locale, t],
  );

  if (isLoading) {
    return <ShareBookLoader />;
  }

  if (notFound || !album) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-app text-fg-muted">
        <p>{t("share.notFound")}</p>
        <Link href="/" className="text-accent hover:text-accent">
          {t("common.goHome")}
        </Link>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <ThemeBackground theme={album.theme_type} />

      <main className={`relative z-10 flex flex-col items-center ${pageShell} py-16`}>
        <PullToRefresh onRefresh={reloadShare} label={t("common.pullRefresh")}>
          <h1 className="type-title mb-2 text-fg">{album.name}</h1>
          <p className="type-caption mb-4 tracking-[0.3em] text-accent/60">
            {t("share.brandTagline")}
          </p>
          <BgmPlayer bgmUrl={album.bgm_url} className="mb-6" />
          <ReadAloudControls className="mb-4" />
          {constellation && (
            <button
              type="button"
              onClick={() => setShowConstellation(true)}
              className={`${btnSecondary} mb-4`}
            >
              {t("share.constellationStory")}
            </button>
          )}
          {album.mosaic_enabled && (
            <Link
              href={`/share/${shareId}/mosaic?mosaic=1`}
              className={`${btnSecondary} mb-4`}
            >
              {t("share.mosaicLink")}
            </Link>
          )}
          {initialSpread != null && (
            <Book3D
              pages={bookPages}
              initialSpreadIndex={initialSpread}
              autoFlip={initialSpread === 0}
              autoFlipInterval={5000}
              autoFlipResumeAfterMs={30_000}
              theme={album.theme_type}
              soundEnabled
              enableGestures
              enableFullscreen
              enableKeyboardShortcuts
              onSpreadChange={handleSpreadChange}
              onSharePage={(pageIndex) => void handleSharePage(pageIndex)}
            />
          )}
          <p className="type-caption type-mono mt-8">
            {album.view_count} {t("share.viewCount")}
          </p>
          <VisitorStarButton
            shareId={shareId}
            ownerName={album.owner_nickname ?? album.name}
          />
          <SharePhotoRatings shareId={shareId} photos={photos} onUpdate={setPhotos} />
          <CopyLinkButton
            url={shareUrl}
            shareId={shareId}
            albumName={album.name}
            className={`${btnSecondary} mt-4 !rounded-full px-6 py-2`}
          />
          <Link
            href="/auth/register"
            className={`${btnSecondary} mt-6 !rounded-full px-6 py-2`}
          >
            {t("share.createYourAlbum")}
          </Link>
        </PullToRefresh>
      </main>

      <CoupleConstellationModal
        open={showConstellation}
        onClose={() => setShowConstellation(false)}
        data={constellation}
      />
    </div>
  );
}
