"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { apiFetch, type VoiceMessageItem } from "@/lib/api";
import { hapticSuccess } from "@/lib/haptic";
import { stellarToast } from "@/lib/toast";
import { btnSecondary } from "@/lib/ui";

const MAX_SECONDS = 30;

interface VoiceMessageRecorderProps {
  albumId: string;
  compact?: boolean;
  className?: string;
  onSent?: (message: VoiceMessageItem) => void;
}

function pickMimeType(): string | undefined {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  if (typeof MediaRecorder === "undefined") return undefined;
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export default function VoiceMessageRecorder({
  albumId,
  compact = false,
  className = "",
  onSent,
}: VoiceMessageRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startTimeRef = useRef(0);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopRecording();
      stopStream();
    };
  }, [stopRecording, stopStream]);

  const uploadRecording = useCallback(
    async (blob: Blob, durationSeconds: number) => {
      setIsUploading(true);
      const ext = blob.type.includes("mp4") ? ".m4a" : ".webm";
      const form = new FormData();
      form.append("file", blob, `voice${ext}`);
      form.append("duration_seconds", String(Math.min(durationSeconds, MAX_SECONDS)));

      const { data, error } = await apiFetch<{ message: VoiceMessageItem }>(
        `/api/albums/${albumId}/voice-messages`,
        { method: "POST", body: form },
      );

      setIsUploading(false);

      if (error || !data?.message) {
        stellarToast.error(error ?? "语音留言发送失败");
        return;
      }

      hapticSuccess([15, 30, 15]);
      stellarToast.voiceSent();
      onSent?.(data.message);
    },
    [albumId, onSent],
  );

  const startRecording = useCallback(async () => {
    if (isRecording || isUploading) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      stellarToast.error("当前浏览器不支持录音");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const durationSeconds = Math.min(
          (performance.now() - startTimeRef.current) / 1000,
          MAX_SECONDS,
        );
        stopStream();
        setIsRecording(false);
        setElapsed(0);

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        chunksRef.current = [];
        recorderRef.current = null;

        if (blob.size === 0 || durationSeconds < 0.4) {
          stellarToast.error("录音太短，请再试一次");
          return;
        }

        void uploadRecording(blob, durationSeconds);
      };

      startTimeRef.current = performance.now();
      recorder.start(250);
      setIsRecording(true);
      setElapsed(0);

      timerRef.current = setInterval(() => {
        const seconds = (performance.now() - startTimeRef.current) / 1000;
        const clamped = Math.min(seconds, MAX_SECONDS);
        setElapsed(clamped);
        if (clamped >= MAX_SECONDS) {
          stopRecording();
        }
      }, 100);
    } catch {
      stopStream();
      stellarToast.error("无法访问麦克风，请检查权限");
    }
  }, [isRecording, isUploading, stopRecording, stopStream, uploadRecording]);

  const label = isUploading
    ? "发送中…"
    : isRecording
      ? `${Math.ceil(elapsed)}s / ${MAX_SECONDS}s`
      : compact
        ? "留言"
        : "按住说话 · 最长 30 秒";

  return (
    <button
      type="button"
      onClick={() => {
        if (isRecording) {
          stopRecording();
        } else {
          void startRecording();
        }
      }}
      disabled={isUploading}
      className={`${btnSecondary} ${compact ? "!px-3 !py-2 text-xs" : "!px-4 !py-2 text-sm"} ${
        isRecording ? "!border-rose-400/50 !text-rose-200 voice-recording-pulse" : ""
      } ${className}`}
      aria-pressed={isRecording}
      aria-label={isRecording ? "停止录音" : "录制语音留言"}
    >
      {isRecording ? (
        <Square className="mr-1.5 inline h-3.5 w-3.5" aria-hidden />
      ) : (
        <Mic className="mr-1.5 inline h-3.5 w-3.5" aria-hidden />
      )}
      {label}
    </button>
  );
}
