"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Headphones, Link2, Music2, Pause, Play, Volume2 } from "lucide-react";
import { assetUrl } from "@/lib/api";
import { isMobileDevice } from "@/lib/device";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import type { RemoteBgmState } from "@/hooks/useAlbumPresence";
import { btnSecondary, inputBase } from "@/lib/ui";

export interface SharedBgmPlayerProps {
  albumBgmUrl: string | null | undefined;
  className?: string;
  compact?: boolean;
  floatingOnMobile?: boolean;
  controlsVisible?: boolean;
  syncEnabled?: boolean;
  syncConnected?: boolean;
  remoteBgm?: RemoteBgmState | null;
  onBroadcastBgm?: (state: {
    src: string | null;
    playing: boolean;
    currentTime: number;
  }) => void;
  onListenTogether?: () => void;
}

const iconSm = "h-4 w-4";
const DRAG_THRESHOLD = 8;
const TIME_SYNC_INTERVAL_MS = 2500;

function resolveSrc(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  return url.startsWith("http") ? url : assetUrl(url);
}

export default function SharedBgmPlayer({
  albumBgmUrl,
  className = "",
  compact = false,
  floatingOnMobile = false,
  controlsVisible = true,
  syncEnabled = false,
  syncConnected = false,
  remoteBgm = null,
  onBroadcastBgm,
  onListenTogether,
}: SharedBgmPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const applyingRemoteRef = useRef(false);
  const lastBroadcastRef = useRef(0);
  const [activeSrc, setActiveSrc] = useState<string | null>(() =>
    resolveSrc(albumBgmUrl),
  );
  const [customUrl, setCustomUrl] = useState("");
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [showVolume, setShowVolume] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState({ x: 16, y: 0 });
  const keyboardInset = useKeyboardInset();
  const dragState = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  useEffect(() => {
    if (!customUrl.trim()) {
      setActiveSrc(resolveSrc(albumBgmUrl));
    }
  }, [albumBgmUrl, customUrl]);

  const showFloating =
    floatingOnMobile && isMobileDevice() && !controlsVisible && compact;

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setPos({ x: 16, y: window.innerHeight - 100 });
    }
  }, []);

  useEffect(() => {
    if (!showFloating || typeof window === "undefined") return;
    setPos((prev) => ({
      ...prev,
      y: Math.min(prev.y, window.innerHeight - 60 - keyboardInset),
    }));
  }, [keyboardInset, showFloating]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  const broadcast = useCallback(
    (src: string | null, isPlaying: boolean, currentTime: number) => {
      if (!syncEnabled || !onBroadcastBgm || applyingRemoteRef.current) return;
      const now = Date.now();
      if (now - lastBroadcastRef.current < 120) return;
      lastBroadcastRef.current = now;
      onBroadcastBgm({ src, playing: isPlaying, currentTime });
    },
    [syncEnabled, onBroadcastBgm],
  );

  useEffect(() => {
    if (!syncEnabled || !remoteBgm?.src) return;
    const audio = audioRef.current;
    if (!audio) return;

    applyingRemoteRef.current = true;
    const remoteSrc = remoteBgm.src;
    if (remoteSrc !== activeSrc) {
      setActiveSrc(remoteSrc);
      setCustomUrl("");
    }

    const apply = () => {
      if (!audio) return;
      const drift = Math.abs(audio.currentTime - remoteBgm.currentTime);
      if (drift > 1.2) {
        audio.currentTime = remoteBgm.currentTime;
      }
      if (remoteBgm.playing && audio.paused) {
        void audio.play().catch(() => undefined);
      } else if (!remoteBgm.playing && !audio.paused) {
        audio.pause();
      }
      setTimeout(() => {
        applyingRemoteRef.current = false;
      }, 400);
    };

    if (audio.readyState >= 1) {
      apply();
    } else {
      audio.addEventListener("loadedmetadata", apply, { once: true });
    }
  }, [remoteBgm, syncEnabled, activeSrc]);

  useEffect(() => {
    if (!syncEnabled || !playing) return;
    const id = window.setInterval(() => {
      const audio = audioRef.current;
      if (!audio || applyingRemoteRef.current) return;
      broadcast(activeSrc, !audio.paused, audio.currentTime);
    }, TIME_SYNC_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [syncEnabled, playing, activeSrc, broadcast]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !activeSrc) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      broadcast(activeSrc, false, audio.currentTime);
    } else {
      void audio
        .play()
        .then(() => {
          setPlaying(true);
          onListenTogether?.();
          broadcast(activeSrc, true, audio.currentTime);
        })
        .catch(() => setPlaying(false));
    }
  }, [playing, activeSrc, broadcast, onListenTogether]);

  const applyCustomLink = () => {
    const trimmed = customUrl.trim();
    if (!trimmed) return;
    setActiveSrc(trimmed.startsWith("http") ? trimmed : assetUrl(trimmed));
    setShowLinkInput(false);
  };

  const onOrbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragState.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onOrbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || dragState.current.pointerId !== e.pointerId) {
      return;
    }
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    if (!dragState.current.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      dragState.current.moved = true;
    }
    if (dragState.current.moved) {
      const size = 52;
      setPos({
        x: Math.min(
          window.innerWidth - size - 8,
          Math.max(8, dragState.current.origX + dx),
        ),
        y: Math.min(
          window.innerHeight - size - 8 - keyboardInset,
          Math.max(8, dragState.current.origY + dy),
        ),
      });
    }
  };

  const onOrbPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current.pointerId === e.pointerId) {
      if (!dragState.current.moved) toggle();
      dragState.current.active = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const syncBadge =
    syncEnabled && syncConnected ? (
      <span className="flex items-center gap-1 text-[10px] text-accent/80">
        <Headphones className="h-3 w-3" />
        {remoteBgm?.playing ? "一起听" : "可同步"}
      </span>
    ) : null;

  const linkButton = (
    <button
      type="button"
      onClick={() => setShowLinkInput((v) => !v)}
      className={`${btnSecondary} !rounded-full !px-2 !py-2`}
      aria-label="外链音乐"
      title="粘贴音乐链接"
    >
      <Link2 className={iconSm} strokeWidth={2} />
    </button>
  );

  const audioEl = activeSrc ? (
    <audio
      key={activeSrc}
      ref={audioRef}
      src={activeSrc}
      loop
      preload="metadata"
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
    />
  ) : null;

  if (!activeSrc && !albumBgmUrl && !showLinkInput) {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        {linkButton}
        {showLinkInput && (
          <div className="flex items-center gap-1">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="音乐链接 https://…"
              className={`${inputBase} !w-40 !py-1 !text-xs`}
            />
            <button
              type="button"
              onClick={applyCustomLink}
              className={`${btnSecondary} !text-xs`}
            >
              确定
            </button>
          </div>
        )}
      </div>
    );
  }

  if (showFloating && mounted) {
    return createPortal(
      <>
        {audioEl}
        <div
          className={`bgm-floating-orb fixed z-40 flex h-[52px] w-[52px] cursor-grab items-center justify-center rounded-full border border-violet-400/30 bg-violet-950/85 backdrop-blur-md active:cursor-grabbing ${
            playing ? "bgm-floating-orb--playing" : ""
          }`}
          style={{ left: pos.x, top: pos.y }}
          onPointerDown={onOrbPointerDown}
          onPointerMove={onOrbPointerMove}
          onPointerUp={onOrbPointerUp}
          onPointerCancel={onOrbPointerUp}
          role="button"
          aria-label={playing ? "暂停（可拖动）" : "播放（可拖动）"}
        >
          {playing ? (
            <Pause className="h-5 w-5 text-accent" strokeWidth={2} />
          ) : (
            <Music2 className="h-5 w-5 text-accent" strokeWidth={2} />
          )}
        </div>
      </>,
      document.body,
    );
  }

  if (compact) {
    return (
      <div className={`relative flex flex-col gap-1 ${className}`}>
        {audioEl}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggle}
            disabled={!activeSrc}
            className={`${btnSecondary} !rounded-full !px-3 !py-2`}
            aria-label={playing ? "暂停" : "播放"}
          >
            {playing ? (
              <Pause className={iconSm} strokeWidth={2} />
            ) : (
              <Play className={iconSm} strokeWidth={2} />
            )}
          </button>
          {linkButton}
          <button
            type="button"
            onClick={() => setShowVolume((v) => !v)}
            className={`${btnSecondary} !rounded-full !px-2 !py-2`}
            aria-label="音量"
          >
            <Volume2 className={iconSm} strokeWidth={2} />
          </button>
          {syncBadge}
        </div>
        {showLinkInput && (
          <div className="flex items-center gap-1">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="音乐链接"
              className={`${inputBase} !w-36 !py-1 !text-xs`}
            />
            <button
              type="button"
              onClick={applyCustomLink}
              className={`${btnSecondary} !text-xs`}
            >
              确定
            </button>
          </div>
        )}
        {showVolume && (
          <div className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-2xl border border-white/10 bg-black/80 px-4 py-3 backdrop-blur-md">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="h-1 w-24 accent-violet-400"
              aria-label="音量"
              data-no-ripple=""
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-full border border-white/15 bg-black/30 px-4 py-2 backdrop-blur-sm ${className}`}
    >
      {audioEl}
      <button
        type="button"
        onClick={toggle}
        disabled={!activeSrc}
        className="text-fg transition hover:text-fg active:scale-95"
        aria-label={playing ? "暂停" : "播放"}
      >
        {playing ? <Pause className={iconSm} /> : <Play className={iconSm} />}
      </button>
      {linkButton}
      {syncBadge}
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        className="h-1 w-16 accent-violet-400 sm:w-20"
        aria-label="音量"
      />
      {showLinkInput && (
        <input
          type="url"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          placeholder="粘贴音乐链接"
          className={`${inputBase} !w-48 !py-1 !text-xs`}
        />
      )}
    </div>
  );
}
