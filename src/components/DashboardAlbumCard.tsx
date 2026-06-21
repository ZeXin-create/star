"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Heart } from "lucide-react";
import AlbumImage from "@/components/AlbumImage";
import { useAlbumCardNavigate } from "@/components/AlbumBackLink";
import type { AlbumSummary } from "@/lib/api";
import { prefetchAlbumData } from "@/lib/prefetch-album";
import { useI18n } from "@/components/I18nProvider";
import { formatDate } from "@/lib/i18n/format";
import { hapticLongPressConfirm, hapticLongPressStart } from "@/lib/haptic";
import { glassCard } from "@/lib/ui";

interface DashboardAlbumCardProps {
  album: AlbumSummary;
  index: number;
  isNew?: boolean;
  onLongPress?: (album: AlbumSummary) => void;
}

export default function DashboardAlbumCard({
  album,
  index,
  isNew,
  onLongPress,
}: DashboardAlbumCardProps) {
  const { locale, tr } = useI18n();
  const router = useRouter();
  const cardRef = useRef<HTMLAnchorElement>(null);
  const navigateToAlbum = useAlbumCardNavigate(
    album.id,
    album.preview_photo_url ?? album.cover_photo_url,
  );
  const thumb = album.preview_photo_url ?? album.cover_photo_url ?? null;
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showPartnerTip, setShowPartnerTip] = useState(false);
  const prefetched = useRef(false);

  const warmAlbum = () => {
    if (prefetched.current) return;
    prefetched.current = true;
    router.prefetch(`/album/${album.id}`);
    prefetchAlbumData(album.id);
  };

  const handleTouchStart = () => {
    if (!onLongPress) return;
    hapticLongPressStart();
    longPressTimer.current = setTimeout(() => {
      hapticLongPressConfirm();
      onLongPress(album);
    }, 500);
  };

  const clearLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  return (
    <Link
      ref={cardRef}
      href={`/album/${album.id}`}
      data-album-id={album.id}
      onClick={(e) => navigateToAlbum(e, cardRef.current)}
      className={`album-flip-scene group block p-0 ${glassCard} ${
        isNew ? "card-fly-in-from-offscreen" : "card-fly-in"
      }`}
      style={{ animationDelay: `${index * 50}ms` }}
      onMouseEnter={warmAlbum}
      onFocus={warmAlbum}
      onTouchStart={(e) => {
        warmAlbum();
        handleTouchStart();
      }}
      onTouchEnd={clearLongPress}
      onTouchMove={clearLongPress}
      onContextMenu={(e) => {
        if (onLongPress) {
          e.preventDefault();
          hapticLongPressStart();
          hapticLongPressConfirm();
          onLongPress(album);
        }
      }}
    >
      <div className="album-flip-inner relative aspect-[4/3] w-full">
        {/* Front */}
        <div className="album-flip-face absolute inset-0 overflow-hidden rounded-2xl bg-white/5">
          {thumb ? (
            <AlbumImage
              src={thumb}
              alt={album.name}
              fill
              sizePreset="card"
              className="transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-2xl text-fg-subtle sm:text-3xl">
              ✦
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-bg)]/90 via-transparent to-transparent" />

          {album.is_partner && (
            <div
              className="absolute left-2 top-2 flex items-center gap-0.5 sm:left-3 sm:top-3"
              onMouseEnter={() => setShowPartnerTip(true)}
              onMouseLeave={() => setShowPartnerTip(false)}
            >
              <Heart
                className="icon-hover-play heartbeat-icon h-4 w-4 fill-rose-400/80 text-danger/80"
                strokeWidth={1.5}
              />
              <Heart
                className="icon-hover-play heartbeat-icon heartbeat-icon-delay h-4 w-4 fill-violet-400/80 text-violet-400/80"
                strokeWidth={1.5}
              />
              {showPartnerTip && (
                <span className="type-meta ml-1 rounded-full bg-black/50 px-2 py-0.5 backdrop-blur-sm">
                  {tr("dashboardCard.sharedWithPartner")}
                </span>
              )}
            </div>
          )}

          <span className="type-caption type-mono absolute right-2 top-2 rounded-full border border-white/10 bg-black/40 px-1.5 py-0.5 sm:right-3 sm:top-3 sm:px-2">
            {album.photo_count} {tr("dashboardCard.photoCount")}
          </span>

          <div className="absolute inset-x-0 bottom-0 p-[var(--space-card)] sm:p-4">
            <h2 className="type-heading text-fg truncate">{album.name}</h2>
            <p className="type-caption mt-1 truncate">
              {tr("dashboardCard.shareCode")}
              {album.share_id}
            </p>
          </div>
        </div>

        {/* Back */}
        <div className="album-flip-face album-flip-back absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--color-border)] bg-gradient-to-br from-[var(--color-bg-elevated)]/95 via-[var(--color-bg)]/95 to-violet-950/40 p-4 text-center backdrop-blur-md">
          <div className="mb-2 flex items-center gap-1.5">
            {["0s", "0.4s", "0.8s"].map((delay) => (
              <span
                key={delay}
                className="album-card-sparkle text-xs text-warm/80"
                style={{ animationDelay: delay }}
              >
                ✦
              </span>
            ))}
          </div>
          <p className="font-serif text-sm leading-relaxed text-accent/90 sm:text-base">
            {album.star_sentence || tr("dashboardCard.noStarSentence")}
          </p>
          <p className="type-meta mt-3 tracking-widest">
            {tr("dashboardCard.starLabel")}
          </p>
          <p className="type-meta type-mono mt-4 text-fg-subtle">
            {tr("dashboardCard.createdAt")} {formatDate(locale, album.created_at)}
          </p>
        </div>
      </div>
    </Link>
  );
}
