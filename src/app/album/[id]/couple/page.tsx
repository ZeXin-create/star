"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import ThemeBackground from "@/components/ThemeBackground";
import CoupleSpacePanel from "@/components/CoupleSpacePanel";
import CoupleConstellationModal from "@/components/CoupleConstellationModal";
import CouplePageSkeleton from "@/components/CouplePageSkeleton";
import { useT } from "@/components/I18nProvider";
import { apiFetch, type AlbumDetail } from "@/lib/api";
import { fetchAlbumConstellation, type ConstellationData } from "@/lib/constellation";
import { loadCoupleRitual } from "@/lib/couple-ritual";
import { usePartnerVoiceMessages } from "@/hooks/usePartnerVoiceMessages";
import { pageShell } from "@/lib/ui";

export default function AlbumCouplePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useT();
  const { isLoading: authLoading } = useRequireAuth();
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [constellation, setConstellation] = useState<ConstellationData | null>(null);
  const [showConstellation, setShowConstellation] = useState(false);

  const { messages } = usePartnerVoiceMessages({
    albumId: id,
    enabled: !!album?.partner_user_id && !authLoading,
  });

  useEffect(() => {
    if (authLoading) return;
    setLoading(true);
    void (async () => {
      const { data } = await apiFetch<{ album: AlbumDetail }>(`/api/albums/${id}`);
      const a = data?.album ?? null;
      setAlbum(a);
      if (a?.has_constellation) {
        setConstellation(await fetchAlbumConstellation(id));
      }
      setLoading(false);
    })();
  }, [id, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="relative min-h-screen bg-app">
        <CouplePageSkeleton />
      </div>
    );
  }

  if (!album?.partner_user_id) {
    return (
      <div
        className={`mx-auto max-w-lg bg-app ${pageShell} py-20 text-center text-fg-muted`}
      >
        <p>{t("couple.noPartner")}</p>
        <Link href={`/album/${id}`} className="mt-4 inline-block text-accent">
          {t("couple.backToAlbum")}
        </Link>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <ThemeBackground theme={album.theme_type} />
      <main className={`relative z-10 mx-auto max-w-3xl ${pageShell} pb-16 pt-6`}>
        <CoupleSpacePanel
          album={album}
          ritualProgress={loadCoupleRitual(id)}
          hasConstellation={!!album.has_constellation}
          hasVoice={messages.length > 0}
          onOpenConstellation={() => setShowConstellation(true)}
        />
      </main>
      <CoupleConstellationModal
        open={showConstellation}
        data={constellation}
        onClose={() => setShowConstellation(false)}
      />
    </div>
  );
}
