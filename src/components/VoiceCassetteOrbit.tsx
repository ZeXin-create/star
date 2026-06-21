"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, assetUrl, type VoiceMessageItem } from "@/lib/api";
import { playUiClick } from "@/lib/ui-sound";

interface VoiceCassetteOrbitProps {
  albumId: string;
  messages: VoiceMessageItem[];
  className?: string;
}

function VoiceCassetteOrbitInner({
  albumId,
  messages,
  className = "",
}: VoiceCassetteOrbitProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  const handlePlay = useCallback(
    async (message: VoiceMessageItem) => {
      playUiClick("soft");

      if (playingId === message.id) {
        audioRef.current?.pause();
        setPlayingId(null);
        return;
      }

      audioRef.current?.pause();
      const audio = new Audio(assetUrl(message.audio_url));
      audioRef.current = audio;
      setPlayingId(message.id);

      audio.onended = () => setPlayingId(null);
      audio.onerror = () => {
        setPlayingId(null);
      };

      if (!message.is_mine && !message.listened_at) {
        void apiFetch(`/api/albums/${albumId}/voice-messages/${message.id}/listen`, {
          method: "POST",
        });
      }

      try {
        await audio.play();
      } catch {
        setPlayingId(null);
      }
    },
    [albumId, playingId],
  );

  if (messages.length === 0) return null;

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 ${className}`}
      aria-hidden={false}
    >
      <CassetteScene messages={messages} playingId={playingId} onPlay={handlePlay} />
    </div>
  );
}

interface CassetteSceneProps {
  messages: VoiceMessageItem[];
  playingId: string | null;
  onPlay: (message: VoiceMessageItem) => void;
}

const CassetteScene = dynamic(() => import("@/components/VoiceCassetteScene"), {
  ssr: false,
  loading: () => null,
});

export default VoiceCassetteOrbitInner;
