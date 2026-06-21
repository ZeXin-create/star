"use client";

import { useCallback, useEffect, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import {
  isReadAloudEnabled,
  isReadAloudPaused,
  isReadAloudSpeaking,
  isSpeechSupported,
  pauseReadAloud,
  resumeReadAloud,
  setReadAloudEnabled,
  stopReadAloud,
} from "@/lib/read-aloud";
import { btnSecondary } from "@/lib/ui";

interface ReadAloudControlsProps {
  compact?: boolean;
  className?: string;
}

export default function ReadAloudControls({
  compact = false,
  className = "",
}: ReadAloudControlsProps) {
  const [enabled, setEnabled] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setEnabled(isReadAloudEnabled());
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      setSpeaking(isReadAloudSpeaking());
      setPaused(isReadAloudPaused());
    }, 200);
    return () => clearInterval(id);
  }, [enabled]);

  const toggleEnabled = useCallback(() => {
    const next = !enabled;
    setReadAloudEnabled(next);
    setEnabled(next);
    if (!next) stopReadAloud();
  }, [enabled]);

  if (!isSpeechSupported()) return null;

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleEnabled}
        className={`${btnSecondary} text-xs sm:text-sm ${className}`}
        title={enabled ? "关闭朗读" : "开启朗读"}
      >
        {enabled ? (
          <Volume2 className="mr-1 inline h-4 w-4" strokeWidth={1.5} />
        ) : (
          <VolumeX className="mr-1 inline h-4 w-4" strokeWidth={1.5} />
        )}
        {enabled ? "朗读中" : "朗读"}
      </button>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={toggleEnabled}
        className={`${btnSecondary} !rounded-full !px-4 !py-2 !text-sm`}
      >
        {enabled ? (
          <Volume2 className="mr-1.5 inline h-4 w-4 text-accent" strokeWidth={1.5} />
        ) : (
          <VolumeX className="mr-1.5 inline h-4 w-4" strokeWidth={1.5} />
        )}
        {enabled ? "朗读模式已开启" : "开启朗读模式"}
      </button>
      {enabled && speaking && (
        <button
          type="button"
          onClick={() => {
            if (paused) resumeReadAloud();
            else pauseReadAloud();
          }}
          className={`${btnSecondary} !rounded-full !px-3 !py-2 !text-sm`}
        >
          {paused ? (
            <>
              <Play className="mr-1 inline h-4 w-4" strokeWidth={1.5} />
              继续
            </>
          ) : (
            <>
              <Pause className="mr-1 inline h-4 w-4" strokeWidth={1.5} />
              暂停
            </>
          )}
        </button>
      )}
    </div>
  );
}
