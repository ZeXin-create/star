"use client";

import type { PresencePeer } from "@/hooks/useAlbumPresence";

interface AlbumPresenceIndicatorProps {
  peers: PresencePeer[];
  currentSpreadIndex: number;
}

export default function AlbumPresenceIndicator({
  peers,
  currentSpreadIndex,
}: AlbumPresenceIndicatorProps) {
  const viewingSame = peers.filter((p) => p.page_index === currentSpreadIndex);
  const elsewhere = peers.filter((p) => p.page_index !== currentSpreadIndex);

  if (peers.length === 0) return null;

  return (
    <div className="pointer-events-none absolute right-4 top-4 z-40 flex flex-col items-end gap-2">
      {viewingSame.map((peer) => (
        <div
          key={peer.client_id}
          className="flex items-center gap-2 rounded-full border border-emerald-400/30 bg-black/50 px-2 py-1 backdrop-blur-md"
          title={`${peer.nickname} 正在看这一页`}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/40 text-xs text-fg">
            {peer.avatar_initial}
          </span>
          <span className="text-[10px] text-emerald-200/80">同页阅读</span>
        </div>
      ))}
      {elsewhere.map((peer) => (
        <div
          key={peer.client_id}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-2 py-1 backdrop-blur-md"
          title={`${peer.nickname} 在第 ${peer.page_index + 1} 跨页`}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs text-fg-muted">
            {peer.avatar_initial}
          </span>
          <span className="text-[10px] text-fg-subtle">第 {peer.page_index + 1} 页</span>
        </div>
      ))}
    </div>
  );
}
