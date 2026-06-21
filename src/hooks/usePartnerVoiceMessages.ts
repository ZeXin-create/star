"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, getToken, getWsApiBase, type VoiceMessageItem } from "@/lib/api";

const MAX_RECONNECT_DELAY = 15_000;

interface UsePartnerVoiceMessagesOptions {
  albumId: string;
  enabled: boolean;
}

export function usePartnerVoiceMessages({
  albumId,
  enabled,
}: UsePartnerVoiceMessagesOptions) {
  const [messages, setMessages] = useState<VoiceMessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enabledRef = useRef(enabled);
  const albumIdRef = useRef(albumId);

  useEffect(() => {
    enabledRef.current = enabled;
    albumIdRef.current = albumId;
  }, [enabled, albumId]);

  const upsertMessage = useCallback((message: VoiceMessageItem) => {
    setMessages((prev) => {
      const others = prev.filter((m) => m.id !== message.id);
      return [message, ...others].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    });
  }, []);

  const loadMessages = useCallback(async () => {
    if (!albumIdRef.current) return;
    setIsLoading(true);
    const { data, error } = await apiFetch<{ messages: VoiceMessageItem[] }>(
      `/api/albums/${albumIdRef.current}/voice-messages`,
    );
    setIsLoading(false);
    if (!error && data?.messages) {
      setMessages(data.messages);
    }
  }, []);

  const connect = useCallback(() => {
    if (!enabledRef.current || !albumIdRef.current) return;

    const token = getToken();
    if (!token) return;

    const wsUrl = getWsApiBase().replace(/^http/, "ws");
    const ws = new WebSocket(
      `${wsUrl}/ws/albums/${albumIdRef.current}/presence?token=${encodeURIComponent(token)}`,
    );
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectAttemptRef.current = 0;
      setConnected(true);
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (!enabledRef.current) return;

      const delay = Math.min(
        1000 * 2 ** reconnectAttemptRef.current,
        MAX_RECONNECT_DELAY,
      );
      reconnectAttemptRef.current += 1;
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string);
        if (msg.type === "voice_message" && msg.message) {
          upsertMessage(msg.message as VoiceMessageItem);
        }
      } catch {
        // ignore malformed messages
      }
    };
  }, [upsertMessage]);

  useEffect(() => {
    if (!enabled || !albumId) {
      wsRef.current?.close();
      wsRef.current = null;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      setConnected(false);
      setMessages([]);
      return;
    }

    void loadMessages();
    connect();

    return () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [albumId, enabled, connect, loadMessages]);

  const addLocalMessage = useCallback(
    (message: VoiceMessageItem) => {
      upsertMessage(message);
    },
    [upsertMessage],
  );

  const removeMessage = useCallback((messageId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  }, []);

  return {
    messages,
    isLoading,
    connected,
    reload: loadMessages,
    addLocalMessage,
    removeMessage,
  };
}
