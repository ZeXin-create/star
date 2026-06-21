"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Music2, Pause, Play, Volume2 } from "lucide-react";
import { assetUrl } from "@/lib/api";
import { isMobileDevice } from "@/lib/device";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { btnSecondary } from "@/lib/ui";

interface BgmPlayerProps {
  bgmUrl: string | null | undefined;
  className?: string;
  compact?: boolean;
  /** Mobile reading mode: show draggable orb when bottom controls hidden */
  floatingOnMobile?: boolean;
  controlsVisible?: boolean;
}

const iconSm = "h-4 w-4";
const DRAG_THRESHOLD = 8;

export default function BgmPlayer({
  bgmUrl,
  className = "",
  compact = false,
  floatingOnMobile = false,
  controlsVisible = true,
}: BgmPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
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

  const src = bgmUrl ? (bgmUrl.startsWith("http") ? bgmUrl : assetUrl(bgmUrl)) : null;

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

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      void audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [playing, src]);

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
      const maxX = window.innerWidth - size - 8;
      const maxY = window.innerHeight - size - 8 - keyboardInset;
      setPos({
        x: Math.min(maxX, Math.max(8, dragState.current.origX + dx)),
        y: Math.min(maxY, Math.max(8, dragState.current.origY + dy)),
      });
    }
  };

  const onOrbPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current.pointerId === e.pointerId) {
      if (!dragState.current.moved) {
        toggle();
      }
      dragState.current.active = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  if (!src) return null;

  const audioEl = (
    <audio
      key={src}
      ref={audioRef}
      src={src}
      loop
      preload="metadata"
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
    />
  );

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
          aria-label={playing ? "暂停背景音乐（可拖动）" : "播放背景音乐（可拖动）"}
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
      <div className={`relative ${className}`}>
        {audioEl}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggle}
            className={`${btnSecondary} !rounded-full !px-3 !py-2`}
            aria-label={playing ? "暂停音乐" : "播放音乐"}
          >
            {playing ? (
              <Pause className={iconSm} strokeWidth={2} />
            ) : (
              <Play className={iconSm} strokeWidth={2} />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowVolume((v) => !v)}
            className={`${btnSecondary} !rounded-full !px-2 !py-2`}
            aria-label="音量"
          >
            <Volume2 className={iconSm} strokeWidth={2} />
          </button>
        </div>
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
      className={`flex items-center gap-3 rounded-full border border-white/15 bg-black/30 px-4 py-2 backdrop-blur-sm ${className}`}
    >
      {audioEl}
      <button
        type="button"
        onClick={toggle}
        className="text-fg transition hover:text-fg active:scale-95"
        aria-label={playing ? "暂停音乐" : "播放音乐"}
      >
        {playing ? (
          <Pause className={iconSm} strokeWidth={2} />
        ) : (
          <Play className={iconSm} strokeWidth={2} />
        )}
      </button>
      <span className="hidden text-xs text-fg-subtle sm:inline">BGM</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        className="h-1 w-16 accent-violet-400 sm:w-20"
        aria-label="音量"
        data-no-ripple=""
      />
    </div>
  );
}
