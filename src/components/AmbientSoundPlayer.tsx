"use client";

import { useCallback, useEffect, useState } from "react";
import { Sparkles, Volume2, VolumeX } from "lucide-react";
import {
  isAmbientEnabled,
  isAmbientPlaying,
  setAmbientDucked,
  setAmbientEnabled,
  startAmbientSound,
  stopAmbientSound,
} from "@/lib/ambient-sound";
import { unlockAudio } from "@/lib/audio-context";
import { btnSecondary } from "@/lib/ui";

interface AmbientSoundPlayerProps {
  className?: string;
  compact?: boolean;
  /** Lower ambient when BGM is playing */
  ducked?: boolean;
}

const iconSm = "h-4 w-4";

export default function AmbientSoundPlayer({
  className = "",
  compact = false,
  ducked = false,
}: AmbientSoundPlayerProps) {
  const [enabled, setEnabled] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setEnabled(isAmbientEnabled());
  }, []);

  useEffect(() => {
    setAmbientDucked(ducked);
  }, [ducked]);

  useEffect(() => {
    if (!enabled) {
      stopAmbientSound();
      setPlaying(false);
      return;
    }

    const onGesture = () => {
      unlockAudio();
      if (startAmbientSound()) {
        setPlaying(true);
      }
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };

    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture);

    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      stopAmbientSound();
      setPlaying(false);
    };
  }, [enabled]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaying(isAmbientPlaying());
    }, 800);
    return () => window.clearInterval(id);
  }, []);

  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    setAmbientEnabled(next);
    if (next) {
      unlockAudio();
      if (startAmbientSound()) setPlaying(true);
    } else {
      stopAmbientSound();
      setPlaying(false);
    }
  }, [enabled]);

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        className={`${btnSecondary} !rounded-full !px-3 !py-2 ${className}`}
        aria-label={enabled ? "关闭星空氛围音" : "开启星空氛围音"}
        title={enabled ? "星空氛围音：开" : "星空氛围音：关"}
      >
        {enabled && playing ? (
          <Sparkles className={`${iconSm} text-accent`} strokeWidth={2} />
        ) : enabled ? (
          <Volume2 className={`${iconSm} text-fg-muted`} strokeWidth={2} />
        ) : (
          <VolumeX className={`${iconSm} text-fg-subtle`} strokeWidth={2} />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`flex items-center gap-2 rounded-full border border-white/10 bg-black/25 px-3 py-1.5 text-xs text-fg-muted backdrop-blur-sm transition hover:border-white/20 hover:text-fg-muted ${className}`}
      aria-label={enabled ? "关闭星空氛围音" : "开启星空氛围音"}
    >
      {enabled && playing ? (
        <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={2} />
      ) : (
        <VolumeX className="h-3.5 w-3.5" strokeWidth={2} />
      )}
      <span>氛围音</span>
    </button>
  );
}
