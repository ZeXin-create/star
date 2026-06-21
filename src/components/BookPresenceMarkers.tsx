"use client";

import type { PresencePeer } from "@/hooks/useAlbumPresence";

interface BookPresenceMarkersProps {
  peers: PresencePeer[];
  totalSpreads: number;
  currentSpreadIndex: number;
}

export default function BookPresenceMarkers({
  peers,
  totalSpreads,
  currentSpreadIndex,
}: BookPresenceMarkersProps) {
  if (peers.length === 0) return null;

  const spreadCount = Math.max(1, totalSpreads);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40" aria-hidden>
      <div className="relative mx-auto h-8 w-full max-w-[min(100%,720px)]">
        {peers.map((peer) => {
          const pct = spreadCount <= 1 ? 50 : (peer.page_index / (spreadCount - 1)) * 100;
          const isSamePage = peer.page_index === currentSpreadIndex;

          return (
            <div
              key={peer.client_id}
              className="absolute bottom-0 -translate-x-1/2"
              style={{ left: `${pct}%` }}
              title={`${peer.nickname} · 第 ${peer.page_index + 1} 跨页`}
            >
              <div
                className={`relative flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-medium text-fg shadow-lg ${
                  isSamePage
                    ? "border-emerald-400/60 bg-emerald-500/30 presence-breathe"
                    : "border-violet-400/40 bg-violet-600/40"
                }`}
              >
                {isSamePage && (
                  <span className="presence-breathe-ring absolute inset-0 rounded-full border border-emerald-300/50" />
                )}
                {peer.avatar_initial}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
