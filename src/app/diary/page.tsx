"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Heart } from "lucide-react";
import AlbumImage from "@/components/AlbumImage";
import EmptyState from "@/components/EmptyState";
import Modal from "@/components/Modal";
import PullToRefresh from "@/components/PullToRefresh";
import ScrollBlurHeader from "@/components/ScrollBlurHeader";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { useI18n, useT } from "@/components/I18nProvider";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { usePreventDuplicate } from "@/hooks/usePreventDuplicate";
import { useThrottledCallback } from "@/hooks/useThrottledCallback";
import {
  useUnsavedChangesGuard,
  confirmLeaveIfDirty,
} from "@/hooks/useUnsavedChangesGuard";
import {
  apiFetch,
  assetUrl,
  type AlbumSummary,
  type DiaryEntry,
  type PhotoItem,
} from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft-storage";
import { formatBilingualStar } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/format";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import PhotoGridSkeleton from "@/components/PhotoGridSkeleton";
import ListPageSkeleton from "@/components/ListPageSkeleton";
import GlassSelect from "@/components/GlassSelect";
import { btnGhost, btnPrimary, glassCardStatic, inputBase, pageShell } from "@/lib/ui";
import FlowField from "@/components/FlowField";

export default function DiaryPage() {
  const t = useT();
  const { locale } = useI18n();
  const { isLoading: authLoading } = useRequireAuth();
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [body, setBody] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [albumId, setAlbumId] = useState("");
  const [photoId, setPhotoId] = useState("");
  const [saving, setSaving] = useState(false);
  const { isSubmitting, guard } = usePreventDuplicate();
  const draftKey = "diary-compose";

  const composeDirty =
    showForm &&
    Boolean(
      title.trim() ||
      titleEn.trim() ||
      body.trim() ||
      bodyEn.trim() ||
      eventDate ||
      albumId ||
      photoId,
    );

  useUnsavedChangesGuard(composeDirty);

  const persistDraft = useThrottledCallback(() => {
    if (!showForm) return;
    saveDraft(draftKey, { title, titleEn, body, bodyEn, eventDate, albumId, photoId });
  }, 1000);

  useEffect(() => {
    persistDraft();
  }, [title, titleEn, body, bodyEn, eventDate, albumId, photoId, showForm, persistDraft]);

  useEffect(() => {
    if (!showForm) return;
    const draft = loadDraft<{
      title?: string;
      titleEn?: string;
      body?: string;
      bodyEn?: string;
      eventDate?: string;
      albumId?: string;
      photoId?: string;
    }>(draftKey);
    if (!draft) return;

    if (!draft.title?.trim() && !draft.body?.trim()) {
      clearDraft(draftKey);
      return;
    }

    if (window.confirm("发现未保存的日记草稿，是否恢复？")) {
      if (draft.title != null) setTitle(draft.title);
      if (draft.titleEn != null) setTitleEn(draft.titleEn);
      if (draft.body != null) setBody(draft.body);
      if (draft.bodyEn != null) setBodyEn(draft.bodyEn);
      if (draft.eventDate != null) setEventDate(draft.eventDate);
      if (draft.albumId != null) setAlbumId(draft.albumId);
      if (draft.photoId != null) setPhotoId(draft.photoId);
    }
  }, [showForm, draftKey]);

  const load = useCallback(async () => {
    const [diaryRes, albumsRes] = await Promise.all([
      apiFetch<{ entries: DiaryEntry[] }>("/api/diary"),
      apiFetch<{ albums: AlbumSummary[] }>("/api/albums"),
    ]);
    setEntries(diaryRes.data?.entries ?? []);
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
    if (!title.trim() || !eventDate) return;

    await guard(async () => {
      setSaving(true);
      const { data } = await apiFetch<{ entry: DiaryEntry }>("/api/diary", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          title_en: titleEn.trim() || null,
          body: body.trim() || null,
          body_en: bodyEn.trim() || null,
          event_date: new Date(eventDate).toISOString(),
          album_id: albumId || null,
          photo_id: photoId || null,
        }),
      });
      setSaving(false);
      if (data?.entry) {
        clearDraft(draftKey);
        setEntries((prev) =>
          [data.entry, ...prev].sort(
            (a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime(),
          ),
        );
        setShowForm(false);
        setTitle("");
        setTitleEn("");
        setBody("");
        setBodyEn("");
        setEventDate("");
        setAlbumId("");
        setPhotoId("");
      }
    });
  };

  if (authLoading || loading) {
    return (
      <div className="relative min-h-screen text-fg">
        <ScrollBlurHeader className="flex items-center justify-between px-6 py-5 sm:px-12">
          <div className="h-7 w-24 rounded-lg bg-white/5" />
          <div className="h-9 w-20 rounded-full bg-white/5" />
        </ScrollBlurHeader>
        <main className={`${pageShell} max-w-3xl`}>
          <div className="mb-8">
            <div className="h-9 w-48 rounded-lg bg-white/5" />
            <div className="mt-2 h-4 w-64 rounded bg-white/5" />
          </div>
          <ListPageSkeleton variant="diary" />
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
              <h1 className="type-display text-fg">{t("diary.title")}</h1>
              <p className="type-body-sm mt-1 text-fg-muted">{t("diary.subtitle")}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className={`${btnPrimary} shrink-0 !text-sm`}
            >
              {t("diary.addEvent")}
            </button>
          </div>

          {entries.length === 0 ? (
            <EmptyState
              icon="✦"
              variant="coalesce"
              title={t("diary.emptyTitle")}
              description={t("diary.emptyDesc")}
              actionLabel={t("diary.emptyAction")}
              onAction={() => setShowForm(true)}
            />
          ) : (
            <ol className="relative border-l border-violet-500/30 pl-6">
              {entries.map((entry, i) => {
                const displayTitle =
                  locale === "en" ? entry.title_en || entry.title : entry.title;
                const displayBody = formatBilingualStar(
                  locale,
                  entry.body,
                  entry.body_en,
                );
                const thumb = entry.photo_display_url ?? entry.image_url ?? null;
                return (
                  <li key={entry.id} className="diary-timeline-item relative mb-10">
                    <span className="absolute -left-[1.65rem] top-1 flex h-3 w-3 items-center justify-center rounded-full bg-violet-500 ring-4 ring-[#030014]">
                      <Heart className="h-2 w-2 fill-white text-fg" strokeWidth={2} />
                    </span>
                    <time className="type-mono text-xs text-accent/60">
                      {formatDate(locale, entry.event_date, { month: "long" })}
                    </time>
                    <h3 className="type-heading mt-1 text-fg">{displayTitle}</h3>
                    {entry.title_en && entry.title !== entry.title_en && (
                      <p className="text-sm text-fg-subtle">{entry.title_en}</p>
                    )}
                    {displayBody && (
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-fg-muted">
                        {displayBody}
                      </p>
                    )}
                    {thumb && (
                      <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
                        <div className="relative aspect-video w-full max-w-xs">
                          <AlbumImage src={thumb} alt="" fill sizes="320px" />
                        </div>
                        {entry.album_id && entry.photo_id && (
                          <Link
                            href={`/album/${entry.album_id}?photo=${entry.photo_id}`}
                            className="block px-3 py-2 text-xs text-accent hover:text-accent"
                          >
                            {t("diary.viewPhoto")} →
                          </Link>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </main>
      </PullToRefresh>

      <Modal
        isOpen={showForm}
        onClose={() => {
          if (!confirmLeaveIfDirty(composeDirty)) return;
          if (!title.trim() && !body.trim()) clearDraft(draftKey);
          setShowForm(false);
        }}
        maxWidth="max-w-md"
      >
        <h2 className="type-title text-fg">{t("diary.addEvent")}</h2>
        <form onSubmit={(e) => void handleCreate(e)} className="mt-4 space-y-3">
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("diary.eventDate")}
            </label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className={inputBase}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("diary.titleZh")}
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={100}
              className={inputBase}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("diary.titleEn")}
            </label>
            <input
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              maxLength={100}
              className={inputBase}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("diary.bodyZh")}
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              maxLength={2000}
              className={`${inputBase} resize-none`}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("diary.bodyEn")}
            </label>
            <textarea
              value={bodyEn}
              onChange={(e) => setBodyEn(e.target.value)}
              rows={3}
              maxLength={2000}
              className={`${inputBase} resize-none`}
            />
          </FlowField>
          <FlowField>
            <label className="mb-1 block text-xs text-fg-muted">
              {t("diary.linkPhoto")}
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
            <div>
              <p className="mb-2 text-xs text-fg-muted">{t("diary.linkPhoto")}</p>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setPhotoId("")}
                  className={`flex h-16 items-center justify-center rounded-xl border text-xs ${
                    !photoId
                      ? "border-violet-400/50 bg-violet-500/10"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  {t("diary.noPhoto")}
                </button>
                {photos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPhotoId(p.id)}
                    className={`relative h-16 overflow-hidden rounded-xl border ${
                      photoId === p.id
                        ? "border-violet-400/50 ring-2 ring-violet-400/30"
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
              {photoId && albumId && (
                <Link
                  href={`/album/${albumId}?photo=${photoId}`}
                  className="mt-2 inline-block text-xs text-accent hover:text-accent"
                >
                  {t("diary.viewPhoto")} →
                </Link>
              )}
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
              {t("common.save")}
            </BtnLoadingLabel>
          </button>
        </form>
      </Modal>
    </div>
  );
}
