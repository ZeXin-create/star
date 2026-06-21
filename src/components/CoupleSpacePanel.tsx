"use client";

import Link from "next/link";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import type { AlbumDetail } from "@/lib/api";
import MosaicPanel from "@/components/mosaic/MosaicPanel";
import StarCompanionWidget from "@/components/StarCompanionWidget";
import VoiceMessageRecorder from "@/components/VoiceMessageRecorder";
import { ritualCompleteRatio, type CoupleRitualProgress } from "@/lib/couple-ritual";
import { btnSecondary, glassCardStatic } from "@/lib/ui";

interface CoupleSpacePanelProps {
  album: AlbumDetail;
  ritualProgress: CoupleRitualProgress;
  hasConstellation: boolean;
  hasVoice: boolean;
  onOpenConstellation: () => void;
}

export default function CoupleSpacePanel({
  album,
  ritualProgress,
  hasConstellation,
  hasVoice,
  onOpenConstellation,
}: CoupleSpacePanelProps) {
  const t = useT();
  const ratio = Math.round(ritualCompleteRatio(ritualProgress) * 100);
  const partnerName = album.partner_nickname ?? "TA";

  return (
    <section className={`w-full p-5 ${glassCardStatic}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-danger/70">COUPLE SPACE</p>
          <h2 className="type-heading text-fg">{t("couple.spaceTitle")}</h2>
          <p className="type-caption mt-1 text-fg-subtle">
            {formatMessage(t("couple.spaceSubtitle"), { name: partnerName })}
          </p>
        </div>
        <span className="rounded-full border border-rose-400/25 bg-rose-950/30 px-3 py-1 text-xs text-rose-100">
          {t("couple.ritualPercent")} {ratio}%
        </span>
      </div>

      <StarCompanionWidget albumId={album.id} hasPartner className="mb-6" />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={onOpenConstellation}
          className={`rounded-xl border p-3 text-left transition ${
            hasConstellation
              ? "border-violet-400/30 bg-violet-950/20"
              : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-violet-400/25"
          }`}
        >
          <span className="text-lg">✦</span>
          <p className="mt-1 text-sm text-fg">{t("couple.constellation")}</p>
          <p className="text-[10px] text-fg-subtle">
            {hasConstellation
              ? t("couple.constellationDone")
              : t("couple.constellationPending")}
          </p>
        </button>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
          <span className="text-lg">🎙</span>
          <p className="mt-1 text-sm text-fg">{t("couple.voice")}</p>
          <p className="text-[10px] text-fg-subtle">
            {hasVoice ? t("couple.voiceHas") : t("couple.voiceEmpty")}
          </p>
          <div className="mt-2">
            <VoiceMessageRecorder albumId={album.id} compact />
          </div>
        </div>
        <Link
          href={`/mosaic/${album.id}`}
          className={`rounded-xl border p-3 transition ${
            album.mosaic_enabled
              ? "border-amber-400/30 bg-amber-950/15"
              : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-amber-400/25"
          }`}
        >
          <span className="text-lg">🌌</span>
          <p className="mt-1 text-sm text-fg">{t("couple.mosaic")}</p>
          <p className="text-[10px] text-fg-subtle">
            {album.mosaic_enabled
              ? formatMessage(t("couple.mosaicLit"), {
                  percent: Math.round((album.mosaic_fill_ratio ?? 0) * 100),
                })
              : t("couple.mosaicPending")}
          </p>
        </Link>
      </div>

      {album.mosaic_enabled && (
        <MosaicPanel
          albumId={album.id}
          albumName={album.name}
          shareId={album.share_id}
          mosaicEnabled
          isOwner={album.is_owner}
          compact
        />
      )}

      <Link
        href={`/album/${album.id}`}
        className={`${btnSecondary} mt-4 inline-block !text-xs`}
      >
        {t("couple.backToAlbum")}
      </Link>
    </section>
  );
}
