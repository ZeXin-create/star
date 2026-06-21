"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { formatDate } from "@/lib/i18n/format";
import { activityToStarCount, isPlanetDormant } from "@/lib/galaxy-star-chain-mock";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";
import { btnGhost, btnPrimary, btnSecondary, glassCardStatic } from "@/lib/ui";

interface PlanetInfoCardProps {
  planet: StarChainPlanet;
  onClose: () => void;
}

export default function PlanetInfoCard({ planet, onClose }: PlanetInfoCardProps) {
  const { locale, tr } = useI18n();
  const stars = activityToStarCount(planet.activity);
  const dormant = isPlanetDormant(planet);
  const shareHref = planet.shareId ? `/share/${planet.shareId}` : null;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div
        className={`relative w-full max-w-sm p-6 ${glassCardStatic}`}
        role="dialog"
        aria-labelledby="planet-card-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg px-2 py-1 text-fg-subtle transition hover:bg-[var(--color-surface)] hover:text-fg-muted"
          aria-label={tr("common.close")}
        >
          ✕
        </button>

        <p className="type-body-sm text-accent/80">PLANET PROFILE</p>
        <h2 id="planet-card-title" className="type-title mt-1 text-fg">
          {planet.nickname}
        </h2>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-fg-muted">{tr("galaxy.activity")}</span>
          <span className="text-lg tracking-wider text-warm" aria-label={`${stars}`}>
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={i < stars ? "opacity-100" : "opacity-25"}>
                ★
              </span>
            ))}
          </span>
          <span className="type-mono text-xs text-fg-subtle">
            {Math.round(planet.activity * 100)}%
          </span>
          {dormant && (
            <span className="rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-xs text-fg-muted">
              {tr("galaxy.dormant")}
            </span>
          )}
        </div>

        <p className="type-body-sm mt-2 text-fg-subtle">
          {tr("galaxy.lastActive")} {formatDate(locale, planet.lastActiveAt)}
          {planet.satellites.length > 0 && (
            <span className="ml-2 text-accent/70">
              · {planet.satellites.length} {tr("galaxy.satellites")}
            </span>
          )}
        </p>

        <p className="type-body-sm mt-4 text-fg-subtle">{tr("galaxy.planetStory")}</p>

        {planet.mosaicEnabled && planet.entityId && (
          <div className="mt-4 rounded-xl border border-violet-400/20 bg-violet-950/30 p-3">
            <p className="text-xs text-accent/80">
              {tr("galaxy.mosaicProgress")}{" "}
              {Math.round((planet.mosaicFillRatio ?? 0) * 100)}%
            </p>
            {planet.mosaicImageUrl && (
              <p className="mt-1 text-[10px] text-fg-subtle">{tr("galaxy.mosaicDone")}</p>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {shareHref ? (
            <Link href={shareHref} className={`${btnPrimary} !px-5 !py-2 !text-sm`}>
              {tr("galaxy.viewAlbum")}
            </Link>
          ) : (
            <span
              className={`${btnPrimary} pointer-events-none !px-5 !py-2 !text-sm opacity-40`}
            >
              {tr("galaxy.noPublicAlbum")}
            </span>
          )}
          {planet.mosaicEnabled && planet.entityId && (
            <Link
              href={`/mosaic/${planet.entityId}`}
              className={`${btnSecondary} !px-5 !py-2 !text-sm`}
            >
              {tr("galaxy.viewMosaic")}
            </Link>
          )}
          <button type="button" onClick={onClose} className={`${btnGhost} !text-sm`}>
            {tr("galaxy.exploreMore")}
          </button>
        </div>
      </div>
    </div>
  );
}
