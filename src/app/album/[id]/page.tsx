"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, use } from "react";
import {
  apiFetch,
  assetUrl,
  getShareUrl,
  type AlbumDetail,
  type PhotoItem,
} from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { useScrollHideChrome } from "@/hooks/useScrollHideChrome";
import { useAuthStore } from "@/store/useAuthStore";
import ThemeBackground from "@/components/ThemeBackground";
import type { Book3DHandle, BookPage } from "@/components/Book3D";
import PhotoManager from "@/components/PhotoManager";
import AlbumBackLink from "@/components/AlbumBackLink";
import CopyLinkButton from "@/components/CopyLinkButton";
import AmbientSoundPlayer from "@/components/AmbientSoundPlayer";
import SharedBgmPlayer from "@/components/SharedBgmPlayer";
import ScrollBlurHeader from "@/components/ScrollBlurHeader";
import StardustLeaderboard from "@/components/StardustLeaderboard";
import PullToRefresh from "@/components/PullToRefresh";
import ReadAloudControls from "@/components/ReadAloudControls";
import EmptyState from "@/components/EmptyState";
import PhotoGridSkeleton from "@/components/PhotoGridSkeleton";
import AnniversaryCoverOverlay from "@/components/AnniversaryCoverOverlay";
import BookPresenceMarkers from "@/components/BookPresenceMarkers";
import VoiceMessageRecorder from "@/components/VoiceMessageRecorder";
import {
  isPresenceSyncEnabled,
  setPresenceSyncEnabled,
  useAlbumPresence,
} from "@/hooks/useAlbumPresence";
import { usePartnerVoiceMessages } from "@/hooks/usePartnerVoiceMessages";
import { buildShareCopyText } from "@/lib/share-copy";
import { buildSpreads } from "@/lib/book-spreads";
import { formatBilingualStar } from "@/lib/i18n";
import { isAnniversaryToday } from "@/lib/anniversary";
import {
  ALBUM_PHOTOS_EMPTY_DESCRIPTIONS,
  ALBUM_PHOTOS_EMPTY_TITLES,
} from "@/lib/empty-state-copy";
import { useI18n } from "@/components/I18nProvider";
import { THEMES } from "@/lib/themes";
import { btnGhost, btnPrimary, btnSecondary, pageShell } from "@/lib/ui";
import { playUiClick } from "@/lib/ui-sound";
import OfflineReadBanner from "@/components/OfflineReadBanner";
import OfflineDownloadButton from "@/components/OfflineDownloadButton";
import StarCompanionWidget from "@/components/StarCompanionWidget";
import { cacheAlbumBundle, getCachedAlbumBundle } from "@/lib/offline-album-cache";
import { recordCompanionActivity } from "@/lib/star-companion-api";
import { stellarToast } from "@/lib/toast";
import { pickWeightedRandomPhoto } from "@/lib/moonlight-box";
import { fetchAlbumConstellation, type ConstellationData } from "@/lib/constellation";
import { COUPLE_RITUAL_START_EVENT, shouldShowRitualWizard } from "@/lib/couple-ritual";

const Book3D = dynamic(() => import("@/components/Book3D"), { ssr: false });
const PhotoUploader = dynamic(() => import("@/components/PhotoUploader"));
const FeaturedMemoriesPanel = dynamic(() => import("@/components/FeaturedMemoriesPanel"));
const MosaicPanel = dynamic(() => import("@/components/mosaic/MosaicPanel"));
const AlbumSettingsPanel = dynamic(() => import("@/components/AlbumSettingsPanel"));
const PdfExportButton = dynamic(() => import("@/components/PdfExportButton"));
const PaymentModal = dynamic(() => import("@/components/PaymentModal"));
const CoupleConstellationModal = dynamic(
  () => import("@/components/CoupleConstellationModal"),
);
const CoupleRitualWizard = dynamic(() => import("@/components/CoupleRitualWizard"));
const TimeMachineHub = dynamic(() => import("@/components/TimeMachineHub"));
const VoiceCassetteOrbit = dynamic(() => import("@/components/VoiceCassetteOrbit"));
const DeleteAlbumModal = dynamic(() => import("@/components/DeleteAlbumModal"));
const VisitorStarsPanel = dynamic(() => import("@/components/VisitorStarsPanel"));
const MoonlightBoxOverlay = dynamic(() => import("@/components/MoonlightBoxOverlay"));

export default function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const focusPhotoId = searchParams.get("photo");
  const { isLoading: authLoading } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const { locale, tr } = useI18n();
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [offlineCachedAt, setOfflineCachedAt] = useState<number | null>(null);
  const [showUploader, setShowUploader] = useState(false);
  const [showDeleteAlbum, setShowDeleteAlbum] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [isTogglingPublic, setIsTogglingPublic] = useState(false);
  const [isReadingMode, setIsReadingMode] = useState(false);
  const [showReadingBar, setShowReadingBar] = useState(false);
  const keyboardInset = useKeyboardInset();
  const { visible: chromeVisible } = useScrollHideChrome({
    delayMs: 300,
    enabled: isReadingMode,
  });
  const readingBarShown = showReadingBar && chromeVisible;
  const [isDocFullscreen, setIsDocFullscreen] = useState(false);
  const bookRef = useRef<Book3DHandle>(null);
  const readingBarTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const applyingRemotePage = useRef(false);
  const [presenceSync, setPresenceSync] = useState(false);
  const [showTimeMachine, setShowTimeMachine] = useState(false);
  const [showCoupleRitual, setShowCoupleRitual] = useState(false);
  const [currentSpreadIndex, setCurrentSpreadIndex] = useState(0);
  const [moonlightPhoto, setMoonlightPhoto] = useState<PhotoItem | null>(null);
  const [constellation, setConstellation] = useState<ConstellationData | null>(null);
  const [showConstellation, setShowConstellation] = useState(false);

  useEffect(() => {
    setPresenceSync(isPresenceSyncEnabled());
  }, []);

  useEffect(() => {
    const onRitualStart = (e: Event) => {
      const detail = (e as CustomEvent<{ albumId: string }>).detail;
      if (detail.albumId === id) setShowCoupleRitual(true);
    };
    window.addEventListener(COUPLE_RITUAL_START_EVENT, onRitualStart);
    return () => window.removeEventListener(COUPLE_RITUAL_START_EVENT, onRitualStart);
  }, [id]);

  const hasPartner = !!album?.partner_user_id;

  const handleRemotePage = useCallback(
    (spreadIndex: number, peer: { page_index: number }) => {
      applyingRemotePage.current = true;
      bookRef.current?.goToSpread(spreadIndex);
      setCurrentSpreadIndex(spreadIndex);
      if (hasPartner && peer.page_index === spreadIndex) {
        void recordCompanionActivity(id, "pages");
      }
      setTimeout(() => {
        applyingRemotePage.current = false;
      }, 900);
    },
    [hasPartner, id],
  );

  const handleListenTogether = useCallback(() => {
    if (hasPartner && presenceSync) {
      void recordCompanionActivity(id, "listen");
    }
  }, [hasPartner, id, presenceSync]);

  const { peers, connected, broadcastPage, broadcastBgm, remoteBgm } = useAlbumPresence({
    albumId: id,
    enabled: presenceSync && hasPartner && !!album,
    onRemotePageChange: handleRemotePage,
    onRemoteBgmChange: (state) => {
      if (hasPartner && state.playing) {
        void recordCompanionActivity(id, "listen");
      }
    },
  });

  const {
    messages: voiceMessages,
    addLocalMessage,
    connected: voiceRealtime,
  } = usePartnerVoiceMessages({
    albumId: id,
    enabled: hasPartner && !authLoading && !isLoading,
  });

  useEffect(() => {
    if (!hasPartner) {
      setShowCoupleRitual(false);
      return;
    }
    setShowCoupleRitual(shouldShowRitualWizard(id, true));
  }, [id, hasPartner, album?.mosaic_enabled, constellation, voiceMessages.length]);

  const handleSpreadChange = useCallback(
    (spreadIndex: number) => {
      setCurrentSpreadIndex(spreadIndex);
      if (presenceSync && !applyingRemotePage.current) {
        broadcastPage(spreadIndex);
        if (hasPartner && peers.some((p) => p.page_index === spreadIndex)) {
          void recordCompanionActivity(id, "pages");
        }
      }
    },
    [presenceSync, broadcastPage, hasPartner, peers, id],
  );

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      const [albumRes, photosRes] = await Promise.all([
        apiFetch<{ album: AlbumDetail }>(`/api/albums/${id}`),
        apiFetch<{ photos: PhotoItem[] }>(`/api/albums/${id}/photos`),
      ]);

      if (cancelled) return;

      if (albumRes.status === 403 || photosRes.status === 403) {
        stellarToast.error(albumRes.error ?? photosRes.error ?? tr("album.accessDenied"));
        router.replace("/dashboard");
        return;
      }

      const albumData = albumRes.data?.album;
      if (albumData) {
        const photoList = photosRes.data?.photos ?? [];
        setAlbum(albumData);
        setPhotos(photoList);
        setOfflineCachedAt(null);
        void cacheAlbumBundle(id, albumData, photoList);
        if (albumData.has_constellation) {
          void fetchAlbumConstellation(id).then((data) => {
            if (!cancelled) setConstellation(data);
          });
        } else {
          setConstellation(null);
        }
        setIsLoading(false);
        return;
      }

      const cached = await getCachedAlbumBundle(id);
      if (cached) {
        setAlbum(cached.album);
        setPhotos(cached.photos);
        setOfflineCachedAt(cached.cachedAt);
        setIsLoading(false);
        return;
      }

      if (albumRes.error) {
        stellarToast.error(albumRes.error);
      }
      setIsLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [id, authLoading, router]);

  useEffect(() => {
    if (!isReadingMode) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && moonlightPhoto) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (document.fullscreenElement) {
          void document.exitFullscreen();
        }
        setIsReadingMode(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isReadingMode, moonlightPhoto]);

  useEffect(() => {
    if (!isReadingMode) return;
    setShowReadingBar(true);
    const timer = setTimeout(() => setShowReadingBar(false), 3500);
    return () => clearTimeout(timer);
  }, [isReadingMode]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsDocFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const handleReadingMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isReadingMode) return;
      const nearBottom = e.clientY > window.innerHeight - 80;

      if (readingBarTimer.current) clearTimeout(readingBarTimer.current);

      if (nearBottom) {
        setShowReadingBar(true);
        readingBarTimer.current = setTimeout(() => setShowReadingBar(false), 2000);
      } else if (showReadingBar) {
        readingBarTimer.current = setTimeout(() => setShowReadingBar(false), 2000);
      }
    },
    [isReadingMode, showReadingBar],
  );

  const reloadAlbum = async () => {
    const [albumRes, photosRes] = await Promise.all([
      apiFetch<{ album: AlbumDetail }>(`/api/albums/${id}`),
      apiFetch<{ photos: PhotoItem[] }>(`/api/albums/${id}/photos`),
    ]);
    if (albumRes.status === 403 || photosRes.status === 403) {
      stellarToast.error(albumRes.error ?? photosRes.error ?? tr("album.accessDenied"));
      router.replace("/dashboard");
      return;
    }
    setAlbum(albumRes.data?.album ?? null);
    setPhotos(photosRes.data?.photos ?? []);
    const albumData = albumRes.data?.album;
    if (albumData) {
      setOfflineCachedAt(null);
      void cacheAlbumBundle(id, albumData, photosRes.data?.photos ?? []);
      if (albumData.has_constellation) {
        void fetchAlbumConstellation(id).then(setConstellation);
      } else {
        setConstellation(null);
      }
    }
  };

  const togglePublic = async () => {
    if (!album || !album.is_owner) return;

    setIsTogglingPublic(true);
    const { data } = await apiFetch<{ album: AlbumDetail }>(`/api/albums/${album.id}`, {
      method: "PUT",
      body: JSON.stringify({ is_public: !album.is_public }),
    });

    if (data?.album) {
      setAlbum(data.album);
    }
    setIsTogglingPublic(false);
  };

  const openMoonlightBox = useCallback(() => {
    playUiClick("soft");
    const picked = pickWeightedRandomPhoto(photos);
    if (!picked) {
      stellarToast.info(tr("album.moonlightEmpty"));
      return;
    }
    setMoonlightPhoto(picked);
  }, [photos, tr]);

  const cycleTheme = async () => {
    if (!album) return;

    const currentIdx = THEMES.findIndex((t) => t.value === album.theme_type);
    let nextIdx = (currentIdx + 1) % THEMES.length;

    for (let i = 0; i < THEMES.length; i++) {
      const theme = THEMES[nextIdx];
      if (!theme.premium || isPaid) {
        const { data } = await apiFetch<{ album: AlbumDetail }>(
          `/api/albums/${album.id}`,
          {
            method: "PUT",
            body: JSON.stringify({ theme_type: theme.value }),
          },
        );
        if (data?.album) setAlbum(data.album);
        else if (theme.premium && !isPaid) setShowPayment(true);
        return;
      }
      nextIdx = (nextIdx + 1) % THEMES.length;
    }

    if (!isPaid) setShowPayment(true);
  };

  const shareUrl = album ? getShareUrl(album.share_id) : "";
  const isPaid = user?.is_paid ?? false;

  const handleSharePage = useCallback(
    async (pageIndex: number, _page: BookPage) => {
      if (!album?.is_public) {
        stellarToast.info(tr("album.enablePublicFirst"));
        return;
      }
      try {
        const text = buildShareCopyText(album.share_id, album.name, locale, pageIndex);
        await navigator.clipboard.writeText(text);
        stellarToast.linkCopied();
      } catch {
        stellarToast.error(tr("share.copyFailed"));
      }
    },
    [album, locale],
  );

  const starCaption = album
    ? formatBilingualStar(locale, album.star_sentence, album.star_sentence_en)
    : undefined;

  const bookPages: BookPage[] = [
    {
      id: "cover",
      isCover: true,
      title: album?.name ?? tr("common.appName"),
      caption: starCaption,
      imageUrl: album?.cover_photo_url ? assetUrl(album.cover_photo_url) : undefined,
    },
    ...(constellation
      ? [
          {
            id: "constellation-flyleaf",
            isConstellationFlyleaf: true,
            constellation,
            title: constellation.title,
          } satisfies BookPage,
        ]
      : []),
    ...photos.map((p) => ({
      id: p.id,
      imageUrl: assetUrl(p.display_url),
      caption: p.caption ?? undefined,
    })),
  ];

  const hasBook = bookPages.length > 1 || !!album?.cover_photo_url || !!constellation;
  const totalSpreads = buildSpreads(bookPages).length;
  const showAnniversary = isAnniversaryToday(album?.anniversary_date);
  const currentThemeLabel =
    THEMES.find((th) => th.value === album?.theme_type)?.label ??
    tr("album.themeDefault");

  if (authLoading || isLoading) {
    return (
      <div className="relative min-h-screen bg-app text-fg">
        <div className={`${pageShell} max-w-lg mx-auto`}>
          <div className="mb-6 h-8 w-32 rounded-lg bg-white/5" />
          <div className="mb-4 h-10 w-full max-w-md rounded-2xl bg-white/5" />
          <PhotoGridSkeleton count={6} className="mb-10" />
        </div>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-app text-fg-muted">
        <p>{tr("album.notFound")}</p>
        <Link href="/dashboard" className="text-accent hover:text-accent">
          {tr("album.backToDashboard")}
        </Link>
      </div>
    );
  }

  if (isReadingMode && hasBook) {
    return (
      <div
        className="fixed inset-0 z-20 flex flex-col overflow-hidden"
        onMouseMove={handleReadingMouseMove}
      >
        <ThemeBackground theme={album.theme_type} />

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4">
          <div className="relative w-full max-w-5xl">
            <AnniversaryCoverOverlay visible={showAnniversary} />
            <Book3D
              ref={bookRef}
              pages={bookPages}
              theme={album.theme_type}
              soundEnabled={isPaid}
              enableGestures
              enableFullscreen
              enableDoubleTapFullscreen
              showControls={false}
              stardustEnabled={isPaid}
              pearlescentEnabled={isPaid}
              goldFoilEnabled={isPaid}
              enableKeyboardShortcuts
              onSharePage={handleSharePage}
              onSpreadChange={handleSpreadChange}
              className="h-full w-full"
            />
            <BookPresenceMarkers
              peers={peers}
              totalSpreads={totalSpreads}
              currentSpreadIndex={currentSpreadIndex}
            />
            {hasPartner && voiceMessages.length > 0 ? (
              <VoiceCassetteOrbit albumId={id} messages={voiceMessages} />
            ) : null}
          </div>
        </div>

        {/* 底部控件条 — 默认短暂显示，鼠标移近底边时再次浮现 */}
        <div
          className={`absolute left-0 right-0 z-reading-bar px-4 pt-10 transition-all duration-300 sm:px-8 safe-bottom ${
            showReadingBar && chromeVisible
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-4 opacity-0"
          }`}
          style={{
            bottom: keyboardInset,
            background:
              "linear-gradient(to top, color-mix(in srgb, var(--color-bg) 85%, transparent) 0%, transparent 100%)",
          }}
        >
          <div className="pointer-events-auto mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsReadingMode(false)}
              className={`${btnSecondary} text-xs sm:text-sm`}
            >
              {tr("album.exitReading")}
            </button>
            <button
              type="button"
              onClick={() => void cycleTheme()}
              className={`${btnSecondary} text-xs sm:text-sm`}
              title={tr("album.switchTheme")}
            >
              🎨 {currentThemeLabel}
            </button>
            <AmbientSoundPlayer compact ducked={!!album.bgm_url} />
            <SharedBgmPlayer
              albumBgmUrl={album.bgm_url}
              compact
              floatingOnMobile
              controlsVisible={readingBarShown}
              syncEnabled={presenceSync && hasPartner}
              syncConnected={connected}
              remoteBgm={remoteBgm}
              onBroadcastBgm={broadcastBgm}
              onListenTogether={handleListenTogether}
            />
            <button
              type="button"
              onClick={() => void bookRef.current?.toggleFullscreen()}
              className={`${btnSecondary} text-xs sm:text-sm`}
            >
              {isDocFullscreen ? tr("album.exitFullscreen") : tr("album.fullscreen")}
            </button>
            <ReadAloudControls compact className="text-xs sm:text-sm" />
            {hasPartner && (
              <VoiceMessageRecorder albumId={id} compact onSent={addLocalMessage} />
            )}
            {photos.length > 0 && (
              <button
                type="button"
                onClick={openMoonlightBox}
                className={`${btnSecondary} text-xs sm:text-sm`}
                title={tr("album.moonlightBox")}
              >
                {tr("album.moonlightBox")}
              </button>
            )}
            <label className="flex items-center gap-1.5 text-xs text-fg-muted">
              <input
                type="checkbox"
                checked={presenceSync}
                onChange={(e) => {
                  const on = e.target.checked;
                  setPresenceSyncEnabled(on);
                  setPresenceSync(on);
                }}
                className="rounded border-white/20 bg-white/5 text-violet-500"
              />
              {connected ? tr("album.syncReading") : tr("album.syncPages")}
            </label>
            {presenceSync && hasPartner && (
              <span className="text-[10px] text-accent/60">{tr("album.syncListen")}</span>
            )}
            {hasPartner && voiceRealtime && (
              <span className="text-[10px] text-accent/50">
                {tr("album.voiceRealtime")}
              </span>
            )}
          </div>
        </div>

        <PaymentModal isOpen={showPayment} onClose={() => setShowPayment(false)} />

        <MoonlightBoxOverlay
          photo={moonlightPhoto}
          onClose={() => setMoonlightPhoto(null)}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-app">
      <ThemeBackground theme={album.theme_type} />

      <ScrollBlurHeader className="flex flex-wrap items-center justify-between gap-3 px-6 py-5 sm:px-12">
        <AlbumBackLink
          albumId={id}
          coverUrl={album.cover_photo_url ?? photos[0]?.display_url ?? null}
          className="text-sm text-fg-muted hover:text-fg"
        >
          {tr("album.backDashboard")}
        </AlbumBackLink>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {hasBook && (
            <button
              type="button"
              onClick={() => setIsReadingMode(true)}
              className={btnSecondary}
            >
              {tr("album.read")}
            </button>
          )}
          {photos.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playUiClick("soft");
                setShowTimeMachine(true);
              }}
              className={btnGhost}
            >
              {tr("album.timeMachine")}
            </button>
          )}
          {hasPartner && (
            <Link href={`/album/${id}/couple`} className={btnGhost}>
              {tr("album.coupleSpace")}
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              playUiClick("soft");
              setShowSettings(true);
            }}
            className={btnGhost}
          >
            {tr("album.settings")}
          </button>
          {album.is_owner && (
            <label className="flex items-center gap-2 text-sm text-fg-muted">
              <input
                type="checkbox"
                checked={album.is_public}
                disabled={isTogglingPublic}
                onChange={togglePublic}
                className="rounded border-white/20 bg-white/5 text-violet-500 focus:ring-violet-500/30"
              />
              {tr("album.publicShare")}
            </label>
          )}
          {album.is_public ? (
            <>
              <CopyLinkButton
                url={shareUrl}
                shareId={album.share_id}
                albumName={album.name}
                className={`${btnGhost} !text-accent hover:!text-accent`}
              />
              <Link
                href={`/share/${album.share_id}`}
                className={`${btnGhost} !text-accent hover:!text-accent`}
                target="_blank"
              >
                {tr("album.preview")}
              </Link>
            </>
          ) : (
            album.is_owner && (
              <span className="text-xs text-fg-subtle">
                {tr("album.enablePublicHint")}
              </span>
            )
          )}
          <PdfExportButton
            pages={bookPages}
            albumName={album.name}
            isPaid={isPaid}
            onUpgrade={() => setShowPayment(true)}
          />
          <button
            type="button"
            onClick={() => setShowUploader((v) => !v)}
            className={`${btnPrimary} !px-4 !py-1.5 !text-sm`}
          >
            {showUploader ? tr("album.closeUpload") : tr("album.upload")}
          </button>
        </div>
      </ScrollBlurHeader>

      <main
        className={`relative z-10 flex flex-col items-center ${pageShell} pb-20 pt-4`}
      >
        {offlineCachedAt != null ? (
          <OfflineReadBanner cachedAt={offlineCachedAt} />
        ) : null}
        <PullToRefresh onRefresh={reloadAlbum} label={tr("album.pullRefreshAlbum")}>
          <h1 className="type-title mb-2 text-fg">{album.name}</h1>
          {album.star_sentence && (
            <p
              className={`type-body-sm whitespace-pre-line text-fg-subtle ${album.partner_user_id ? "mb-1" : "mb-4"}`}
            >
              {formatBilingualStar(locale, album.star_sentence, album.star_sentence_en)}
            </p>
          )}
          {album.partner_user_id && album.star_sentence && (
            <p className="mb-4 text-xs text-accent/55">{tr("album.coAuthored")}</p>
          )}
          {!album.is_owner && !album.star_sentence && (
            <p className="mb-4 text-xs text-accent/60">{tr("album.partnerAlbum")}</p>
          )}

          <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
            <OfflineDownloadButton albumId={id} album={album} photos={photos} />
            <AmbientSoundPlayer />
            <SharedBgmPlayer
              albumBgmUrl={album.bgm_url}
              syncEnabled={presenceSync && hasPartner}
              syncConnected={connected}
              remoteBgm={remoteBgm}
              onBroadcastBgm={broadcastBgm}
              onListenTogether={handleListenTogether}
            />
            <ReadAloudControls />
            {photos.length > 0 && (
              <button
                type="button"
                onClick={openMoonlightBox}
                className={btnSecondary}
                title={tr("album.moonlightBox")}
              >
                {tr("album.moonlightBox")}
              </button>
            )}
            {hasPartner && (
              <label className="flex items-center gap-1.5 text-xs text-fg-muted">
                <input
                  type="checkbox"
                  checked={presenceSync}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setPresenceSyncEnabled(on);
                    setPresenceSync(on);
                  }}
                  className="rounded border-white/20 bg-white/5 text-violet-500"
                />
                {connected ? tr("album.syncReading") : tr("album.syncPages")}
              </label>
            )}
            {constellation && (
              <button
                type="button"
                onClick={() => setShowConstellation(true)}
                className={btnSecondary}
              >
                {tr("album.constellationStory")}
              </button>
            )}
            {hasPartner && <VoiceMessageRecorder albumId={id} onSent={addLocalMessage} />}
          </div>

          {hasPartner && (
            <div className="mb-6 w-full max-w-lg">
              <StarCompanionWidget albumId={id} hasPartner={hasPartner} />
            </div>
          )}

          {hasPartner && (
            <p className="mb-4 max-w-lg text-center text-xs text-accent/45">
              {tr("album.voiceCassetteHint")}
              {voiceMessages.length > 0
                ? `${tr("album.voiceCountPrefix")} ${voiceMessages.length}${tr("album.voiceCountSuffix")}`
                : ""}
            </p>
          )}

          {showCoupleRitual && hasPartner && album && (
            <div className="mb-6 w-full max-w-lg">
              <CoupleRitualWizard
                album={album}
                hasConstellation={!!constellation || !!album.has_constellation}
                hasVoice={voiceMessages.length > 0}
                mosaicEnabled={album.mosaic_enabled ?? false}
                onAlbumUpdate={setAlbum}
                onConstellationGenerated={() => {
                  void fetchAlbumConstellation(id).then(setConstellation);
                }}
                onVoiceSent={() => setShowCoupleRitual(shouldShowRitualWizard(id, true))}
                onClose={() => setShowCoupleRitual(false)}
              />
            </div>
          )}

          {showUploader && (
            <div className="mb-10 w-full max-w-lg">
              <PhotoUploader
                albumId={id}
                onUploadComplete={reloadAlbum}
                onDuplicatePhoto={(photoId) => {
                  router.push(`/album/${id}?photo=${photoId}`);
                }}
              />
            </div>
          )}

          {photos.length > 0 ? (
            <div className="mb-10 w-full max-w-lg">
              <StardustLeaderboard albumId={id} photos={photos} />
              <FeaturedMemoriesPanel albumId={id} photos={photos} />
              <PhotoManager
                albumId={id}
                photos={photos}
                onChange={setPhotos}
                focusPhotoId={focusPhotoId}
              />
            </div>
          ) : (
            !showUploader && (
              <EmptyState
                className="mb-10 w-full max-w-lg"
                icon="📷"
                variant="coalesce"
                titlePool={ALBUM_PHOTOS_EMPTY_TITLES}
                descriptionPool={ALBUM_PHOTOS_EMPTY_DESCRIPTIONS}
                actionLabel={tr("album.emptyPhotosAction")}
                onAction={() => setShowUploader(true)}
              />
            )
          )}

          {(album.mosaic_enabled || album.is_owner) && (
            <div className="mb-10 w-full max-w-lg">
              <MosaicPanel
                albumId={id}
                albumName={album.name}
                shareId={album.share_id}
                mosaicEnabled={album.mosaic_enabled ?? false}
                isOwner={album.is_owner}
                compact
              />
            </div>
          )}

          {album.is_owner && album.is_public && <VisitorStarsPanel albumId={id} />}

          {hasBook ? (
            <div id="album-book-stage" className="relative w-full max-w-3xl">
              <AnniversaryCoverOverlay visible={showAnniversary} />
              <Book3D
                pages={bookPages}
                theme={album.theme_type}
                soundEnabled={isPaid}
                enableGestures
                enableFullscreen
                enableDoubleTapFullscreen
                stardustEnabled={isPaid}
                pearlescentEnabled={isPaid}
                goldFoilEnabled={isPaid}
                enableKeyboardShortcuts
                onSharePage={handleSharePage}
              />
              {hasPartner && voiceMessages.length > 0 ? (
                <VoiceCassetteOrbit albumId={id} messages={voiceMessages} />
              ) : null}
            </div>
          ) : null}
        </PullToRefresh>
      </main>

      {showSettings && (
        <AlbumSettingsPanel
          album={album}
          photos={photos}
          isPaid={isPaid}
          onUpdate={setAlbum}
          onClose={() => setShowSettings(false)}
          onUpgrade={() => setShowPayment(true)}
          onDelete={() => setShowDeleteAlbum(true)}
          onConstellationChange={setConstellation}
        />
      )}

      <CoupleConstellationModal
        open={showConstellation}
        onClose={() => setShowConstellation(false)}
        data={constellation}
      />

      <DeleteAlbumModal
        album={
          showDeleteAlbum && album
            ? {
                id: album.id,
                name: album.name,
                cover_photo_url: album.cover_photo_url,
                star_sentence: album.star_sentence,
                share_id: album.share_id,
                photo_count: photos.length,
                created_at: "",
              }
            : null
        }
        onClose={() => setShowDeleteAlbum(false)}
        onDeleted={() => router.push("/dashboard")}
      />

      <PaymentModal isOpen={showPayment} onClose={() => setShowPayment(false)} />

      <MoonlightBoxOverlay
        photo={moonlightPhoto}
        onClose={() => setMoonlightPhoto(null)}
      />

      {album && (
        <TimeMachineHub
          album={album}
          photos={photos}
          open={showTimeMachine}
          onClose={() => setShowTimeMachine(false)}
        />
      )}
    </div>
  );
}
