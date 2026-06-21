"use client";

import { useCallback, useEffect, useState } from "react";
import {
  apiFetch,
  assetUrl,
  type AlbumDetail,
  type AuthUser,
  type PhotoItem,
} from "@/lib/api";
import { toDateInputValue } from "@/lib/anniversary";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft-storage";
import { useThrottledCallback } from "@/hooks/useThrottledCallback";
import {
  useUnsavedChangesGuard,
  confirmLeaveIfDirty,
} from "@/hooks/useUnsavedChangesGuard";
import { usePreventDuplicate } from "@/hooks/usePreventDuplicate";
import { useAuthStore } from "@/store/useAuthStore";
import GlassSelect from "@/components/GlassSelect";
import { THEMES } from "@/lib/themes";
import { playUiClick } from "@/lib/ui-sound";
import { stellarToast } from "@/lib/toast";
import { btnGhost, btnPrimary, glassCardStatic, inputBase } from "@/lib/ui";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import Modal from "@/components/Modal";
import FlowField from "@/components/FlowField";
import PartnerPanel from "@/components/PartnerPanel";
import StarSentencePreview from "@/components/StarSentencePreview";
import { useT } from "@/components/I18nProvider";
import { generateAlbumConstellation, type ConstellationData } from "@/lib/constellation";

interface AlbumSettingsPanelProps {
  album: AlbumDetail;
  photos: PhotoItem[];
  isPaid: boolean;
  onUpdate: (album: AlbumDetail) => void;
  onClose: () => void;
  onUpgrade?: () => void;
  onDelete?: () => void;
  onConstellationChange?: (data: ConstellationData | null) => void;
}

export default function AlbumSettingsPanel({
  album,
  photos,
  isPaid,
  onUpdate,
  onClose,
  onUpgrade,
  onDelete,
  onConstellationChange,
}: AlbumSettingsPanelProps) {
  const t = useT();
  const setUser = useAuthStore((s) => s.setUser);
  const user = useAuthStore((s) => s.user);
  const [name, setName] = useState(album.name);
  const [starSentence, setStarSentence] = useState(album.star_sentence ?? "");
  const [starSentenceEn, setStarSentenceEn] = useState(album.star_sentence_en ?? "");
  const [themeType, setThemeType] = useState(album.theme_type);
  const [bgmUrl, setBgmUrl] = useState(album.bgm_url ?? "");
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(album.cover_photo_url ?? "");
  const [anniversaryDate, setAnniversaryDate] = useState(
    toDateInputValue(album.anniversary_date),
  );
  const [meetingLocation, setMeetingLocation] = useState(album.meeting_location ?? "");
  const [birthday, setBirthday] = useState(toDateInputValue(user?.birthday));
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingMosaic, setIsGeneratingMosaic] = useState(false);
  const [isGeneratingConstellation, setIsGeneratingConstellation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isSubmitting, guard } = usePreventDuplicate();

  const isDirty =
    name.trim() !== album.name ||
    starSentence.trim() !== (album.star_sentence ?? "") ||
    starSentenceEn.trim() !== (album.star_sentence_en ?? "") ||
    themeType !== album.theme_type ||
    (bgmUrl.trim() || "") !== (album.bgm_url ?? "") ||
    (coverPhotoUrl || "") !== (album.cover_photo_url ?? "") ||
    (anniversaryDate || "") !== toDateInputValue(album.anniversary_date) ||
    (meetingLocation.trim() || "") !== (album.meeting_location ?? "");

  useUnsavedChangesGuard(isDirty);

  const handleClose = () => {
    if (!confirmLeaveIfDirty(isDirty)) return;
    onClose();
  };

  const draftKey = `album-settings-${album.id}`;

  useEffect(() => {
    const draft = loadDraft<{
      name?: string;
      starSentence?: string;
      starSentenceEn?: string;
    }>(draftKey);
    if (!draft) return;

    const matchesServer =
      (draft.name ?? album.name) === album.name &&
      (draft.starSentence ?? "") === (album.star_sentence ?? "") &&
      (draft.starSentenceEn ?? "") === (album.star_sentence_en ?? "");
    if (matchesServer) {
      clearDraft(draftKey);
      return;
    }

    const hasDraft =
      (draft.starSentence && draft.starSentence !== (album.star_sentence ?? "")) ||
      (draft.starSentenceEn && draft.starSentenceEn !== (album.star_sentence_en ?? ""));
    if (hasDraft && window.confirm(t("albumSettings.draftRestore"))) {
      if (draft.name) setName(draft.name);
      if (draft.starSentence != null) setStarSentence(draft.starSentence);
      if (draft.starSentenceEn != null) setStarSentenceEn(draft.starSentenceEn);
    }
  }, [album.id, album.star_sentence, album.star_sentence_en, draftKey, t]);

  const persistDraft = useThrottledCallback(() => {
    saveDraft(draftKey, { name, starSentence, starSentenceEn });
  }, 1000);

  useEffect(() => {
    persistDraft();
  }, [name, starSentence, starSentenceEn, persistDraft]);

  const handleThemeChange = (value: string) => {
    const theme = THEMES.find((th) => th.value === value);
    if (theme?.premium && !isPaid) {
      onUpgrade?.();
      return;
    }
    setThemeType(value);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await guard(async () => {
      setIsSaving(true);
      setError(null);

      const payload: Record<string, unknown> = {
        name: name.trim(),
        star_sentence: starSentence.trim() || null,
        star_sentence_en: starSentenceEn.trim() || null,
        theme_type: themeType,
        cover_photo_url: coverPhotoUrl || null,
        anniversary_date: anniversaryDate || null,
        meeting_location: meetingLocation.trim() || null,
      };

      if (bgmUrl.trim()) {
        if (!isPaid) {
          setError(t("albumSettings.bgmPremiumError"));
          setIsSaving(false);
          onUpgrade?.();
          return;
        }
        payload.bgm_url = bgmUrl.trim();
      } else {
        payload.bgm_url = null;
      }

      const { data, error: apiError } = await apiFetch<{ album: AlbumDetail }>(
        `/api/albums/${album.id}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
      );

      if (apiError || !data?.album) {
        setError(apiError ?? t("albumSettings.saveFailed"));
        setIsSaving(false);
        return;
      }

      if (birthday !== toDateInputValue(user?.birthday)) {
        const profileRes = await apiFetch<AuthUser>("/api/auth/profile", {
          method: "PATCH",
          body: JSON.stringify({ birthday: birthday || null }),
        });
        if (profileRes.data) {
          setUser(profileRes.data);
        }
      }

      onUpdate(data.album);
      clearDraft(draftKey);
      setIsSaving(false);
      playUiClick("save");
      stellarToast.settingsSaved();
      onClose();
    });
  };

  const handleGenerateMosaic = async () => {
    setIsGeneratingMosaic(true);
    setError(null);
    const { data, error: apiError } = await apiFetch<{ album: AlbumDetail }>(
      `/api/albums/${album.id}/mosaic-cover`,
      { method: "POST" },
    );
    setIsGeneratingMosaic(false);
    if (apiError || !data?.album) {
      setError(apiError ?? t("albumSettings.mosaicFailed"));
      return;
    }
    setCoverPhotoUrl(data.album.cover_photo_url ?? "");
    onUpdate(data.album);
    stellarToast.info(t("albumSettings.mosaicSuccess"));
  };

  const handleGenerateConstellation = async () => {
    setIsGeneratingConstellation(true);
    setError(null);
    try {
      await apiFetch<{ album: AlbumDetail }>(`/api/albums/${album.id}`, {
        method: "PUT",
        body: JSON.stringify({
          meeting_location: meetingLocation.trim() || null,
          anniversary_date: anniversaryDate || null,
        }),
      });
      const data = await generateAlbumConstellation(album.id);
      onConstellationChange?.(data);
      onUpdate({
        ...album,
        has_constellation: true,
        meeting_location: meetingLocation.trim() || null,
        anniversary_date: anniversaryDate || null,
      });
      stellarToast.info(t("albumSettings.constellationSuccess"));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("albumSettings.constellationFailed"),
      );
    } finally {
      setIsGeneratingConstellation(false);
    }
  };

  return (
    <Modal isOpen onClose={handleClose} panelClassName="max-h-[90vh] overflow-y-auto">
      <h2 className="type-title text-fg">{t("albumSettings.title")}</h2>
      <p className="type-body-sm mt-1 text-fg-muted">{t("albumSettings.subtitle")}</p>

      <form onSubmit={handleSave} className="mt-6 space-y-4">
        <PartnerPanel album={album} onUpdate={onUpdate} />

        <div>
          <label htmlFor="album-name" className="mb-1 block text-sm text-fg-muted">
            {t("albumSettings.albumName")}
          </label>
          <FlowField>
            <input
              id="album-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
              required
              className={inputBase}
            />
          </FlowField>
        </div>

        <div>
          <label htmlFor="star-sentence" className="mb-1 block text-sm text-fg-muted">
            {t("albumSettings.starSentence")}
            {album.partner_user_id && (
              <span className="ml-2 text-xs text-accent/60">
                {t("albumSettings.starSentenceCoAuthored")}
              </span>
            )}
          </label>
          <FlowField>
            <textarea
              id="star-sentence"
              value={starSentence}
              onChange={(e) => setStarSentence(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder={t("albumSettings.starSentencePlaceholder")}
              className={inputBase}
            />
          </FlowField>
          <StarSentencePreview albumName={name} starSentence={starSentence} />
        </div>

        <div>
          <label htmlFor="star-sentence-en" className="mb-1 block text-sm text-fg-muted">
            {t("albumSettings.starSentenceEn")}
          </label>
          <FlowField>
            <textarea
              id="star-sentence-en"
              value={starSentenceEn}
              onChange={(e) => setStarSentenceEn(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder={t("albumSettings.starSentenceEnPlaceholder")}
              className={inputBase}
            />
          </FlowField>
        </div>

        <div>
          <label htmlFor="theme-type" className="mb-1 block text-sm text-fg-muted">
            {t("albumSettings.theme")}
          </label>
          <FlowField>
            <GlassSelect
              id="theme-type"
              value={themeType}
              onChange={handleThemeChange}
              options={THEMES.map((th) => ({
                value: th.value,
                label: `${th.label}${th.premium && !isPaid ? t("common.premiumBadge") : ""}`,
              }))}
            />
          </FlowField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="anniversary-date"
              className="mb-1 block text-sm text-fg-muted"
            >
              {t("albumSettings.anniversary")}
            </label>
            <FlowField>
              <input
                id="anniversary-date"
                type="date"
                value={anniversaryDate}
                onChange={(e) => setAnniversaryDate(e.target.value)}
                className={inputBase}
              />
            </FlowField>
            <p className="mt-1 text-xs text-fg-subtle">
              {t("albumSettings.anniversaryHint")}
            </p>
          </div>
          <div>
            <label htmlFor="user-birthday" className="mb-1 block text-sm text-fg-muted">
              {t("albumSettings.birthday")}
            </label>
            <FlowField>
              <input
                id="user-birthday"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className={inputBase}
              />
            </FlowField>
            <p className="mt-1 text-xs text-fg-subtle">
              {t("albumSettings.birthdayHint")}
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="meeting-location" className="mb-1 block text-sm text-fg-muted">
            {t("albumSettings.meetingLocation")}
          </label>
          <FlowField>
            <input
              id="meeting-location"
              type="text"
              value={meetingLocation}
              onChange={(e) => setMeetingLocation(e.target.value)}
              placeholder={t("albumSettings.meetingLocationPlaceholder")}
              maxLength={100}
              className={inputBase}
            />
          </FlowField>
          <p className="mt-1 text-xs text-fg-subtle">
            {t("albumSettings.meetingLocationHint")}
          </p>
        </div>

        <div
          className={`rounded-xl border border-violet-400/20 bg-violet-500/5 p-4 ${glassCardStatic}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-fg">
                {t("albumSettings.constellationStory")}
              </h3>
              <p className="mt-1 text-xs text-fg-subtle">
                {t("albumSettings.constellationDesc")}
                {album.has_constellation ? t("albumSettings.constellationGenerated") : ""}
              </p>
            </div>
            <button
              type="button"
              disabled={isGeneratingConstellation || isSubmitting}
              onClick={() => void handleGenerateConstellation()}
              className={`${btnPrimary} shrink-0 !px-3 !py-2 !text-xs`}
            >
              {isGeneratingConstellation
                ? t("common.generating")
                : album.has_constellation
                  ? t("albumSettings.regenerateConstellation")
                  : t("albumSettings.generateConstellation")}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="bgm-url" className="mb-1 block text-sm text-fg-muted">
            {t("albumSettings.bgmUrl")}
            {!isPaid && (
              <span className="ml-1 text-xs text-accent/70">
                {t("albumSettings.premiumOnly")}
              </span>
            )}
          </label>
          <FlowField>
            <input
              id="bgm-url"
              type="url"
              value={bgmUrl}
              onChange={(e) => setBgmUrl(e.target.value)}
              placeholder="https://example.com/music.mp3"
              disabled={!isPaid}
              className={`${inputBase} disabled:opacity-40`}
            />
          </FlowField>
        </div>

        {photos.length > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm text-fg-muted">{t("albumSettings.coverPhoto")}</p>
              {photos.length >= 9 && (
                <button
                  type="button"
                  disabled={isGeneratingMosaic || isSubmitting}
                  onClick={() => void handleGenerateMosaic()}
                  className={`${btnGhost} !px-2 !py-1 !text-xs text-accent`}
                >
                  {isGeneratingMosaic
                    ? t("common.generating")
                    : t("albumSettings.mosaicCover")}
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setCoverPhotoUrl("")}
                className={`flex h-16 items-center justify-center rounded-2xl border text-xs text-fg-muted transition active:scale-95 ${
                  !coverPhotoUrl
                    ? "border-violet-400/50 bg-violet-500/10"
                    : "border-white/10 bg-white/5"
                }`}
              >
                {t("common.none")}
              </button>
              {photos.map((photo) => {
                const url = photo.display_url;
                const selected = coverPhotoUrl === url;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setCoverPhotoUrl(url)}
                    className={`relative h-16 overflow-hidden rounded-2xl border transition active:scale-95 ${
                      selected
                        ? "border-violet-400/50 ring-2 ring-violet-400/30"
                        : "border-white/10"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assetUrl(url)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={handleClose} className={`${btnGhost} flex-1`}>
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={isSaving || isSubmitting}
            className={`${btnPrimary} flex-1 !py-2.5 !text-sm`}
          >
            <BtnLoadingLabel
              loading={isSaving || isSubmitting}
              loadingText={t("common.saving")}
            >
              {t("common.save")}
            </BtnLoadingLabel>
          </button>
        </div>

        {album.is_owner && onDelete && (
          <div className="mt-6 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onDelete}
              className={`${btnGhost} w-full text-danger`}
            >
              {t("albumSettings.moveToTrash")}
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
