"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import AlbumImage from "@/components/AlbumImage";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import ListPageSkeleton from "@/components/ListPageSkeleton";
import EmptyState from "@/components/EmptyState";
import FlowField from "@/components/FlowField";
import GlassSelect from "@/components/GlassSelect";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import Modal from "@/components/Modal";
import PullToRefresh from "@/components/PullToRefresh";
import ScrollBlurHeader from "@/components/ScrollBlurHeader";
import TimeCapsuleCountdown from "@/components/TimeCapsuleCountdown";
import TimeCapsuleShatterOverlay from "@/components/TimeCapsuleShatterOverlay";
import { useI18n, useT } from "@/components/I18nProvider";
import { usePreventDuplicate } from "@/hooks/usePreventDuplicate";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  useUnsavedChangesGuard,
  confirmLeaveIfDirty,
} from "@/hooks/useUnsavedChangesGuard";
import {
  apiFetch,
  assetUrl,
  type AlbumSummary,
  type PhotoItem,
  type TimeCapsule,
} from "@/lib/api";
import { formatDate } from "@/lib/i18n/format";
import { stellarToast } from "@/lib/toast";
import { btnGhost, btnPrimary, glassCardStatic, inputBase, pageShell } from "@/lib/ui";

const UNLOCK_OPTIONS = [
  { value: "1", labelKey: "timeCapsule.years1" as const },
  { value: "3", labelKey: "timeCapsule.years3" as const },
  { value: "5", labelKey: "timeCapsule.years5" as const },
];

const HISTORY_STATE_KEY = "time-capsule-form";

function isUnlockDue(capsule: TimeCapsule) {
  return new Date(capsule.unlock_at).getTime() <= Date.now();
}

export default function TimeCapsulePage() {
  const t = useT();
  const { locale } = useI18n();
  const { isLoading: authLoading } = useRequireAuth();
  const [capsules, setCapsules] = useState<TimeCapsule[]>([]);
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [unlockYears, setUnlockYears] = useState("3");
  const [albumId, setAlbumId] = useState("");
  const [photoId, setPhotoId] = useState("");
  const [saving, setSaving] = useState(false);
  const [openedCapsule, setOpenedCapsule] = useState<TimeCapsule | null>(null);
  const { isSubmitting, guard } = usePreventDuplicate();
  const ignorePopStateRef = useRef(false);

  const composeDirty =
    showForm && Boolean(title.trim() || body.trim() || albumId || photoId);
  useUnsavedChangesGuard(composeDirty);

  const resetFormFields = useCallback(() => {
    setTitle("");
    setBody("");
    setUnlockYears("3");
    setAlbumId("");
    setPhotoId("");
  }, []);

  const closeForm = useCallback(() => {
    if (!confirmLeaveIfDirty(composeDirty)) return;
    setShowForm(false);
    resetFormFields();
    if (typeof window !== "undefined" && window.history.state?.[HISTORY_STATE_KEY]) {
      ignorePopStateRef.current = true;
      window.history.back();
    }
  }, [composeDirty, resetFormFields]);

  const openForm = useCallback(() => {
    setShowForm(true);
    if (typeof window !== "undefined" && !window.history.state?.[HISTORY_STATE_KEY]) {
      window.history.pushState({ [HISTORY_STATE_KEY]: true }, "");
    }
  }, []);

  useEffect(() => {
    if (!showForm) return;

    const onPopState = () => {
      if (ignorePopStateRef.current) {
        ignorePopStateRef.current = false;
        return;
      }
      if (!confirmLeaveIfDirty(composeDirty)) {
        window.history.pushState({ [HISTORY_STATE_KEY]: true }, "");
        return;
      }
      setShowForm(false);
      resetFormFields();
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [showForm, composeDirty, resetFormFields]);

  const load = useCallback(async () => {
    const [capsuleRes, albumsRes] = await Promise.all([
      apiFetch<{ capsules: TimeCapsule[] }>("/api/time-capsules"),
      apiFetch<{ albums: AlbumSummary[] }>("/api/albums"),
    ]);
    setCapsules(capsuleRes.data?.capsules ?? []);
    setAlbums(albumsRes.data?.albums ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    void load();
  }, [authLoading, load]);

  useEffect(() => {
    if (!albumId) {
      setPhotos([]);
      setPhotoId("");
      return;
    }
    apiFetch<{ photos: PhotoItem[] }>(`/api/albums/${albumId}/photos`).then(({ data }) =>
      setPhotos(data?.photos ?? []),
    );
  }, [albumId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await guard(async () => {
      setSaving(true);
      const { data, error } = await apiFetch<{ capsule: TimeCapsule }>(
        "/api/time-capsules",
        {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            body: body.trim() || null,
            unlock_years: Number(unlockYears),
            album_id: albumId || null,
            photo_id: photoId || null,
          }),
        },
      );
      setSaving(false);

      if (error || !data?.capsule) {
        stellarToast.error(error ?? t("timeCapsule.createFailed"));
        return;
      }

      setCapsules((prev) =>
        [...prev, data.capsule].sort(
          (a, b) => new Date(a.unlock_at).getTime() - new Date(b.unlock_at).getTime(),
        ),
      );
      setShowForm(false);
      resetFormFields();
      if (typeof window !== "undefined" && window.history.state?.[HISTORY_STATE_KEY]) {
        ignorePopStateRef.current = true;
        window.history.back();
      }
      stellarToast.info(t("timeCapsule.sealed"));
    });
  };

  const handleOpen = async (capsule: TimeCapsule) => {
    if (capsule.status === "opened") {
      setOpenedCapsule(capsule);
      return;
    }
    if (!isUnlockDue(capsule) && capsule.status === "sealed") {
      stellarToast.info(t("timeCapsule.notYet"));
      return;
    }

    const { data, error } = await apiFetch<{ capsule: TimeCapsule }>(
      `/api/time-capsules/${capsule.id}/open`,
      { method: "POST" },
    );

    if (error || !data?.capsule) {
      stellarToast.error(error ?? t("timeCapsule.openFailed"));
      return;
    }

    setCapsules((prev) => prev.map((c) => (c.id === data.capsule.id ? data.capsule : c)));
    setOpenedCapsule(data.capsule);
  };

  const sealed = capsules.filter((c) => c.status === "sealed" && !isUnlockDue(c));
  const ready = capsules.filter(
    (c) => c.status === "ready" || (c.status === "sealed" && isUnlockDue(c)),
  );
  const opened = capsules.filter((c) => c.status === "opened");

  if (authLoading || loading) {
    return (
      <div className="relative min-h-screen text-fg">
        <ScrollBlurHeader className="flex items-center justify-between px-6 py-5 sm:px-12">
          <div className="h-7 w-24 rounded-lg bg-white/5" />
          <div className="h-9 w-20 rounded-full bg-white/5" />
        </ScrollBlurHeader>
        <main className={`${pageShell} max-w-3xl`}>
          <div className="mb-8">
            <div className="h-9 w-56 rounded-lg bg-white/5" />
            <div className="mt-2 h-4 w-72 rounded bg-white/5" />
          </div>
          <ListPageSkeleton variant="capsule" />
        </main>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen text-fg">
      <ScrollBlurHeader className="flex items-center justify-between px-6 py-5 sm:px-12">
        <Link href="/dashboard" className="font-serif text-xl text-fg">
          {t("common.appName")}
        </Link>
        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          <Link href="/dashboard" className={btnGhost}>
            {t("common.back")}
          </Link>
        </div>
      </ScrollBlurHeader>

      <PullToRefresh onRefresh={load}>
        <main className={`${pageShell} max-w-3xl`}>
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <h1 className="type-display flex items-center gap-2 text-fg">
                <span aria-hidden>💊</span>
                {t("timeCapsule.title")}
              </h1>
              <p className="type-body-sm mt-1 text-fg-muted">
                {t("timeCapsule.subtitle")}
              </p>
            </div>
            <button
              type="button"
              onClick={openForm}
              className={`${btnPrimary} shrink-0 !text-sm`}
            >
              {t("timeCapsule.writeLetter")}
            </button>
          </div>

          {ready.length > 0 && (
            <section className="mb-8">
              <h2 className="type-heading mb-3 text-warm/90">
                {t("timeCapsule.readySection")}
              </h2>
              <ul className="space-y-3">
                {ready.map((capsule) => (
                  <li key={capsule.id} className={`p-4 ${glassCardStatic}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-fg">{capsule.title}</p>
                        <p className="type-mono mt-1 text-xs text-warm/60">
                          {formatDate(locale, capsule.unlock_at, { month: "long" })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleOpen(capsule)}
                        className={`${btnPrimary} !px-4 !py-2 !text-xs`}
                      >
                        {t("timeCapsule.openNow")}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {capsules.length === 0 ? (
            <EmptyState
              icon="✦"
              variant="coalesce"
              title={t("timeCapsule.emptyTitle")}
              description={t("timeCapsule.emptyDesc")}
              actionLabel={t("timeCapsule.writeLetter")}
              onAction={openForm}
            />
          ) : (
            <>
              {sealed.length > 0 && (
                <section className="mb-8">
                  <h2 className="type-heading mb-3 text-fg-muted">
                    {t("timeCapsule.sealedSection")}
                  </h2>
                  <ul className="space-y-3">
                    {sealed.map((capsule) => (
                      <li key={capsule.id} className={`p-4 ${glassCardStatic}`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-medium text-fg">{capsule.title}</p>
                            <p className="mt-1 text-xs text-fg-subtle">
                              {capsule.unlock_years === 1
                                ? t("timeCapsule.years1")
                                : capsule.unlock_years === 3
                                  ? t("timeCapsule.years3")
                                  : t("timeCapsule.years5")}
                            </p>
                          </div>
                          <TimeCapsuleCountdown unlockAt={capsule.unlock_at} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {opened.length > 0 && (
                <section>
                  <h2 className="type-heading mb-3 text-fg-muted">
                    {t("timeCapsule.openedSection")}
                  </h2>
                  <ul className="space-y-3">
                    {opened.map((capsule) => {
                      const thumb = capsule.photo_display_url ?? capsule.image_url;
                      return (
                        <li key={capsule.id} className={`p-4 ${glassCardStatic}`}>
                          <button
                            type="button"
                            onClick={() => void handleOpen(capsule)}
                            className="w-full text-left"
                          >
                            <p className="font-medium text-fg">{capsule.title}</p>
                            {capsule.body && (
                              <p className="mt-2 line-clamp-2 text-sm text-fg-muted">
                                {capsule.body}
                              </p>
                            )}
                            {thumb && (
                              <div className="relative mt-3 aspect-video w-full max-w-xs overflow-hidden rounded-lg border border-white/10">
                                <AlbumImage
                                  src={assetUrl(thumb)}
                                  alt=""
                                  fill
                                  sizes="320px"
                                  className="object-cover"
                                />
                              </div>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </>
          )}
        </main>
      </PullToRefresh>

      <Modal isOpen={showForm} onClose={closeForm} closeOnBackdrop maxWidth="max-w-md">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="type-title text-fg">{t("timeCapsule.writeLetter")}</h2>
          <button
            type="button"
            onClick={closeForm}
            className={`${btnGhost} shrink-0 !text-sm`}
          >
            {t("common.cancel")}
          </button>
        </div>
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-3">
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("timeCapsule.letterTitle")}
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={100}
              className={inputBase}
              placeholder={t("timeCapsule.titlePlaceholder")}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("timeCapsule.letterBody")}
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={5}
              maxLength={5000}
              className={`${inputBase} resize-none`}
              placeholder={t("timeCapsule.bodyPlaceholder")}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("timeCapsule.unlockAfter")}
            </label>
            <GlassSelect
              value={unlockYears}
              onChange={setUnlockYears}
              options={UNLOCK_OPTIONS.map((o) => ({
                value: o.value,
                label: t(o.labelKey),
              }))}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("timeCapsule.attachPhoto")}
            </label>
            <GlassSelect
              value={albumId}
              onChange={(value) => {
                setAlbumId(value);
                setPhotoId("");
              }}
              placeholder="—"
              options={albums.map((a) => ({ value: a.id, label: a.name }))}
            />
          </FlowField>
          {photos.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {photos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPhotoId(p.id)}
                  className={`relative h-16 overflow-hidden rounded-xl border ${
                    photoId === p.id
                      ? "border-amber-400/50 ring-2 ring-amber-400/30"
                      : "border-white/10"
                  }`}
                >
                  <AlbumImage
                    src={p.display_url}
                    alt={p.caption ?? ""}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
          <button
            type="submit"
            disabled={saving || isSubmitting}
            className={`${btnPrimary} w-full`}
          >
            <BtnLoadingLabel
              loading={saving || isSubmitting}
              loadingText={t("common.loading")}
            >
              {t("timeCapsule.sealButton")}
            </BtnLoadingLabel>
          </button>
        </form>
      </Modal>

      <TimeCapsuleShatterOverlay
        capsule={openedCapsule}
        locale={locale}
        onClose={() => {
          setOpenedCapsule(null);
        }}
      />
    </div>
  );
}
