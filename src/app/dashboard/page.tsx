"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import AlbumCardContextMenu from "@/components/AlbumCardContextMenu";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import DeleteAlbumModal from "@/components/DeleteAlbumModal";
import DashboardPageSkeleton from "@/components/DashboardPageSkeleton";
import AlbumCardSkeleton from "@/components/AlbumCardSkeleton";
import DashboardAlbumCard from "@/components/DashboardAlbumCard";
import DashboardEmptyState from "@/components/DashboardEmptyState";
import EmptyState from "@/components/EmptyState";
import FlowField from "@/components/FlowField";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import OnboardingTour from "@/components/OnboardingTour";
import { ThemeModeToggle } from "@/components/ThemeModeProvider";
import { useT } from "@/components/I18nProvider";
import LogoutConfirmModal from "@/components/LogoutConfirmModal";
import PullToRefresh from "@/components/PullToRefresh";
import ScrollBlurHeader from "@/components/ScrollBlurHeader";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useScrollAnchor } from "@/hooks/useScrollAnchor";
import { usePreventDuplicate } from "@/hooks/usePreventDuplicate";
import { apiFetch, type AlbumSummary } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuthStore } from "@/store/useAuthStore";
import TimeCapsuleNavBadge from "@/components/TimeCapsuleNavBadge";
import PaymentModal from "@/components/PaymentModal";
import { JoinAlbumForm } from "@/components/PartnerPanel";
import { hapticSuccess } from "@/lib/haptic";
import { trackEvent } from "@/lib/analytics";
import { stellarToast } from "@/lib/toast";
import {
  btnGhost,
  btnPrimary,
  dashboardAlbumGrid,
  glassCardStatic,
  inputBase,
  pageShell,
} from "@/lib/ui";

const ALBUM_PAGE_SIZE = 20;

export default function DashboardPage() {
  const t = useT();
  const router = useRouter();
  const { isLoading: authLoading } = useRequireAuth();
  const logout = useAuthStore((s) => s.logout);
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [totalAlbums, setTotalAlbums] = useState(0);
  const [hasMoreAlbums, setHasMoreAlbums] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showDeleteAlbum, setShowDeleteAlbum] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AlbumSummary | null>(null);
  const loadOffsetRef = useRef(0);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { capture, restore } = useScrollAnchor();
  const [isLoading, setIsLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const [isPublicByDefault, setIsPublicByDefault] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const { isSubmitting: isCreatingGuard, guard: guardCreate } = usePreventDuplicate();
  const isCreatingAlbum = isCreating || isCreatingGuard;
  const [createError, setCreateError] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [meteorFlying, setMeteorFlying] = useState(false);
  const [newAlbumId, setNewAlbumId] = useState<string | null>(null);
  const [contextAlbum, setContextAlbum] = useState<AlbumSummary | null>(null);
  const createBtnRef = useRef<HTMLButtonElement>(null);

  const reloadAlbums = useCallback(
    async (reset = true, search = debouncedSearch) => {
      const offset = reset ? 0 : loadOffsetRef.current;
      const params = new URLSearchParams({
        limit: String(ALBUM_PAGE_SIZE),
        offset: String(offset),
      });
      if (search.trim()) params.set("search", search.trim());

      const { data } = await apiFetch<{
        albums: AlbumSummary[];
        total: number;
        has_more: boolean;
      }>(`/api/albums?${params.toString()}`);

      const next = data?.albums ?? [];
      if (reset) {
        setAlbums(next);
        loadOffsetRef.current = next.length;
      } else {
        setAlbums((prev) => [...prev, ...next]);
        loadOffsetRef.current += next.length;
      }
      setTotalAlbums(data?.total ?? next.length);
      setHasMoreAlbums(data?.has_more ?? false);
    },
    [debouncedSearch],
  );

  useEffect(() => {
    if (authLoading) return;
    setIsLoading(true);
    reloadAlbums(true).finally(() => setIsLoading(false));
  }, [authLoading, debouncedSearch, reloadAlbums]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMoreAlbums || isLoadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        setIsLoadingMore(true);
        capture();
        reloadAlbums(false).finally(() => {
          setIsLoadingMore(false);
          requestAnimationFrame(() => restore());
        });
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMoreAlbums, isLoadingMore, reloadAlbums, capture, restore]);

  const handleLogout = () => {
    setShowLogout(false);
    logout();
    window.location.href = "/";
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    const name = newAlbumName.trim();
    if (!name) {
      setCreateError(t("dashboard.createErrorName"));
      return;
    }

    await guardCreate(async () => {
      setIsCreating(true);
      const { data, error, status } = await apiFetch<{ album: AlbumSummary }>(
        "/api/albums",
        {
          method: "POST",
          body: JSON.stringify({
            name,
            is_public: isPublicByDefault,
          }),
        },
      );

      setIsCreating(false);

      if (error || !data?.album) {
        if (status === 401) {
          setCreateError(t("dashboard.createErrorAuth"));
          return;
        }
        setCreateError(error ?? t("dashboard.createErrorGeneric"));
        return;
      }

      setMeteorFlying(true);
      setNewAlbumId(data.album.id);
      setAlbums((prev) => [data.album, ...prev]);
      setNewAlbumName("");
      hapticSuccess();
      trackEvent("album_created", { albumId: data.album.id });
      stellarToast.albumCreated();

      setTimeout(() => {
        setMeteorFlying(false);
        setIsTransitioning(true);
        setTimeout(() => {
          router.push(`/album/${data.album.id}`);
        }, 450);
      }, 650);
    });
  };

  const scrollToCreate = () => {
    document.getElementById("create-album-form")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  if (authLoading) {
    return (
      <div className="relative min-h-screen bg-app">
        <DashboardPageSkeleton />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-app">
      {meteorFlying && (
        <span className="meteor-btn-fly pointer-events-none fixed z-[60] text-2xl text-warm">
          ☄
        </span>
      )}

      {isTransitioning && (
        <div className="fixed inset-0 z-50 animate-[fadeOut_0.45s_ease-in_forwards] bg-app" />
      )}

      <ScrollBlurHeader className="flex items-center justify-between px-6 py-5 sm:px-12">
        <Link href="/" className="font-serif text-xl text-fg">
          {t("common.appName")}
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <ThemeModeToggle />
          <LocaleSwitcher />
          <Link href="/settings" className={`${btnGhost} text-fg-muted`}>
            {t("nav.settings")}
          </Link>
          <Link href="/dashboard/trash" className={`${btnGhost} text-fg-muted`}>
            {t("nav.trash")}
          </Link>
          <Link href="/galaxy" className={`${btnGhost} text-sky-300/90`}>
            {t("nav.galaxy")}
          </Link>
          <Link href="/diary" className={`${btnGhost} text-accent`}>
            {t("nav.diary")}
          </Link>
          <Link href="/time-capsule" className={`${btnGhost} relative text-warm/90`}>
            💊 {t("nav.timeCapsule")}
            <TimeCapsuleNavBadge />
          </Link>
          <button
            type="button"
            onClick={() => setShowPayment(true)}
            className={`${btnGhost} text-accent hover:text-accent`}
          >
            {t("dashboard.upgrade")}
          </button>
          <button type="button" onClick={() => setShowLogout(true)} className={btnGhost}>
            {t("nav.logout")}
          </button>
        </div>
      </ScrollBlurHeader>

      <PullToRefresh onRefresh={() => reloadAlbums(true)} disabled={isLoading}>
        <main className={`relative z-10 ${pageShell}`}>
          <h1 className="type-display text-fg">{t("dashboard.title")}</h1>
          <p className="type-body-sm mt-2 text-fg-muted">{t("dashboard.subtitle")}</p>

          <form
            id="create-album-form"
            onSubmit={handleCreateAlbum}
            className={`mt-8 space-y-3 p-5 ${glassCardStatic}`}
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <FlowField className="flex-1">
                <input
                  type="text"
                  value={newAlbumName}
                  onChange={(e) => {
                    setNewAlbumName(e.target.value);
                    if (createError) setCreateError(null);
                  }}
                  placeholder={t("dashboard.albumNamePlaceholder")}
                  maxLength={50}
                  required
                  className={`${inputBase} ${createError ? "input-error-shake" : ""}`}
                />
              </FlowField>
              <button
                ref={createBtnRef}
                type="submit"
                disabled={isCreatingAlbum || meteorFlying}
                className={`${btnPrimary} min-w-[7.5rem] ${meteorFlying ? "meteor-btn-fly" : ""}`}
              >
                <BtnLoadingLabel
                  loading={isCreatingAlbum}
                  loadingText={t("dashboard.creating")}
                >
                  {t("dashboard.createAlbum")}
                </BtnLoadingLabel>
              </button>
            </div>
            {createError && <p className="text-sm text-danger">{createError}</p>}
            <label className="flex items-center gap-2 text-sm text-fg-muted">
              <input
                type="checkbox"
                checked={isPublicByDefault}
                onChange={(e) => setIsPublicByDefault(e.target.checked)}
                className="rounded border-white/20 bg-white/5 text-violet-500 focus:ring-violet-500/30"
              />
              {t("dashboard.publicShareDefault")}
            </label>
          </form>

          <div id="join-partner-form" className={`mt-6 p-4 ${glassCardStatic}`}>
            <JoinAlbumForm onJoined={() => reloadAlbums(true)} />
          </div>

          <p id="dashboard-theme-hint" className="mt-4 text-xs text-fg-subtle">
            {t("dashboard.themeHint")}
          </p>

          {albums.length > 0 && (
            <FlowField className="mt-6">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("dashboard.searchPlaceholder")}
                className={inputBase}
              />
            </FlowField>
          )}

          {isLoading ? (
            <div className={`mt-10 ${dashboardAlbumGrid}`}>
              <AlbumCardSkeleton />
              <AlbumCardSkeleton />
              <AlbumCardSkeleton />
            </div>
          ) : albums.length === 0 && debouncedSearch.trim() ? (
            <EmptyState
              className="mt-10"
              icon="🔍"
              variant="drift"
              title={t("dashboard.searchEmptyTitle")}
              description={searchQuery}
              actionLabel={t("dashboard.searchEmptyAction")}
              onAction={() => setSearchQuery("")}
            />
          ) : albums.length === 0 ? (
            <DashboardEmptyState onCreateClick={scrollToCreate} />
          ) : (
            <>
              <div id="dashboard-album-grid" className={`mt-10 ${dashboardAlbumGrid}`}>
                {albums.map((album, index) => (
                  <DashboardAlbumCard
                    key={album.id}
                    album={album}
                    index={index}
                    isNew={album.id === newAlbumId}
                    onLongPress={setContextAlbum}
                  />
                ))}
              </div>
              {hasMoreAlbums && (
                <div ref={loadMoreRef} className="mt-6 flex justify-center py-4">
                  {isLoadingMore ? (
                    <div className={`w-full ${dashboardAlbumGrid}`}>
                      <AlbumCardSkeleton />
                      <AlbumCardSkeleton />
                    </div>
                  ) : (
                    <p className="type-caption type-mono text-fg-subtle">
                      {t("dashboard.loadedPrefix")} {albums.length} / {totalAlbums}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </PullToRefresh>

      <PaymentModal isOpen={showPayment} onClose={() => setShowPayment(false)} />
      <LogoutConfirmModal
        isOpen={showLogout}
        onClose={() => setShowLogout(false)}
        onConfirm={handleLogout}
      />
      <AlbumCardContextMenu
        album={contextAlbum}
        onClose={() => setContextAlbum(null)}
        onDelete={() => {
          setDeleteTarget(contextAlbum);
          setContextAlbum(null);
          setShowDeleteAlbum(true);
        }}
      />
      <DeleteAlbumModal
        album={showDeleteAlbum ? deleteTarget : null}
        onClose={() => {
          setShowDeleteAlbum(false);
          setDeleteTarget(null);
        }}
        onDeleted={() => {
          setShowDeleteAlbum(false);
          setDeleteTarget(null);
          void reloadAlbums(true);
        }}
      />
      <OnboardingTour />
    </div>
  );
}
