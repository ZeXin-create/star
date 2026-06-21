"use client";

import { useCallback, useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { apiFetch, type AlbumDetail } from "@/lib/api";
import { generateAlbumConstellation } from "@/lib/constellation";
import { updateMosaicSettings } from "@/lib/mosaic-api";
import {
  loadCoupleRitual,
  ritualStep,
  saveCoupleRitual,
  type CoupleRitualStep,
} from "@/lib/couple-ritual";
import VoiceMessageRecorder from "@/components/VoiceMessageRecorder";
import { btnGhost, btnPrimary, glassCardStatic } from "@/lib/ui";
import { stellarToast } from "@/lib/toast";

interface CoupleRitualWizardProps {
  album: AlbumDetail;
  hasConstellation: boolean;
  hasVoice: boolean;
  mosaicEnabled: boolean;
  onAlbumUpdate: (album: AlbumDetail) => void;
  onConstellationGenerated: () => void;
  onVoiceSent: () => void;
  onClose: () => void;
}

export default function CoupleRitualWizard({
  album,
  hasConstellation,
  hasVoice,
  mosaicEnabled,
  onAlbumUpdate,
  onConstellationGenerated,
  onVoiceSent,
  onClose,
}: CoupleRitualWizardProps) {
  const t = useT();
  const [progress, setProgress] = useState(() => loadCoupleRitual(album.id));
  const [busy, setBusy] = useState(false);
  const step = ritualStep({
    ...progress,
    constellation: progress.constellation || hasConstellation,
    voice: progress.voice || hasVoice,
    mosaic: progress.mosaic || mosaicEnabled,
  });

  const stepLabels: Record<CoupleRitualStep, string> = {
    constellation: t("ritual.stepConstellation"),
    voice: t("ritual.stepVoice"),
    mosaic: t("ritual.stepMosaic"),
    done: t("ritual.stepDone"),
  };

  useEffect(() => {
    const patch: Partial<typeof progress> = {};
    if (hasConstellation && !progress.constellation) patch.constellation = true;
    if (hasVoice && !progress.voice) patch.voice = true;
    if (mosaicEnabled && !progress.mosaic) patch.mosaic = true;
    if (Object.keys(patch).length) {
      setProgress(saveCoupleRitual(album.id, patch));
    }
  }, [
    album.id,
    hasConstellation,
    hasVoice,
    mosaicEnabled,
    progress.constellation,
    progress.mosaic,
    progress.voice,
  ]);

  const handleGenerateConstellation = useCallback(async () => {
    setBusy(true);
    try {
      await generateAlbumConstellation(album.id);
      onConstellationGenerated();
      setProgress(saveCoupleRitual(album.id, { constellation: true }));
      stellarToast.info(t("ritual.constellationSuccess"));
    } catch (e) {
      stellarToast.error(e instanceof Error ? e.message : t("ritual.generateFailed"));
    } finally {
      setBusy(false);
    }
  }, [album.id, onConstellationGenerated, t]);

  const handleEnableMosaic = useCallback(async () => {
    setBusy(true);
    try {
      await updateMosaicSettings(album.id, { enabled: true });
      const { data } = await apiFetch<{ album: AlbumDetail }>(`/api/albums/${album.id}`);
      if (data?.album) onAlbumUpdate(data.album);
      setProgress(saveCoupleRitual(album.id, { mosaic: true }));
      stellarToast.info(t("ritual.mosaicSuccess"));
    } catch (e) {
      stellarToast.error(e instanceof Error ? e.message : t("ritual.mosaicFailed"));
    } finally {
      setBusy(false);
    }
  }, [album.id, onAlbumUpdate, t]);

  const handleDismiss = useCallback(() => {
    saveCoupleRitual(album.id, { dismissed: true });
    onClose();
  }, [album.id, onClose]);

  if (step === "done") return null;

  return (
    <div className={`mb-6 p-4 ${glassCardStatic} border-amber-400/20`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-warm/70">COUPLE RITUAL</p>
          <h3 className="text-sm font-medium text-fg">{t("ritual.title")}</h3>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className={`${btnGhost} !px-2 !py-1 !text-xs`}
        >
          {t("ritual.later")}
        </button>
      </div>

      <div className="mb-4 flex gap-2">
        {(["constellation", "voice", "mosaic"] as const).map((s, i) => {
          const done =
            (s === "constellation" && (progress.constellation || hasConstellation)) ||
            (s === "voice" && (progress.voice || hasVoice)) ||
            (s === "mosaic" && (progress.mosaic || mosaicEnabled));
          const active = step === s;
          return (
            <div
              key={s}
              className={`flex-1 rounded-lg border px-2 py-2 text-center text-[10px] ${
                done
                  ? "border-emerald-400/30 bg-emerald-950/20 text-emerald-200"
                  : active
                    ? "border-amber-400/40 bg-amber-950/25 text-amber-100"
                    : "border-[var(--color-border)] text-fg-subtle"
              }`}
            >
              {i + 1}. {stepLabels[s]}
            </div>
          );
        })}
      </div>

      {step === "constellation" && (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">{t("ritual.constellationHint")}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGenerateConstellation()}
            className={`${btnPrimary} !text-sm`}
          >
            {busy ? t("ritual.generating") : t("ritual.generateBtn")}
          </button>
        </div>
      )}

      {step === "voice" && (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">{t("ritual.voiceHint")}</p>
          <VoiceMessageRecorder
            albumId={album.id}
            onSent={() => {
              setProgress(saveCoupleRitual(album.id, { voice: true }));
              onVoiceSent();
            }}
          />
        </div>
      )}

      {step === "mosaic" && (
        <div className="space-y-2">
          <p className="text-xs text-fg-muted">{t("ritual.mosaicHint")}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleEnableMosaic()}
            className={`${btnPrimary} !text-sm`}
          >
            {busy ? t("ritual.enabling") : t("ritual.mosaicBtn")}
          </button>
        </div>
      )}
    </div>
  );
}
