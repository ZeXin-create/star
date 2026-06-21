"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getToken, getWsApiBase } from "@/lib/api";

const MAX_RECONNECT_DELAY = 15_000;
const PAGE_DEDUP_MS = 800;

export interface PresencePeer {
  client_id: string;
  user_id: string;
  nickname: string;
  avatar_initial: string;
  page_index: number;
}

export interface RemoteBgmState {
  client_id: string | null;
  nickname: string | null;
  src: string | null;
  playing: boolean;
  currentTime: number;
  updatedAt: number;
}

interface UseAlbumPresenceOptions {
  albumId: string;
  enabled: boolean;
  onRemotePageChange?: (spreadIndex: number, peer: PresencePeer) => void;
  onRemoteBgmChange?: (state: RemoteBgmState) => void;
}

interface PendingPageEvent {
  page_index: number;
  sent_at: number;
}

export function useAlbumPresence({
  albumId,
  enabled,
  onRemotePageChange,
  onRemoteBgmChange,
}: UseAlbumPresenceOptions) {
  const [peers, setPeers] = useState<PresencePeer[]>([]);
  const [connected, setConnected] = useState(false);
  const [remoteBgm, setRemoteBgm] = useState<RemoteBgmState | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const clientIdRef = useRef<string | null>(null);
  const onRemoteRef = useRef(onRemotePageChange);
  const onRemoteBgmRef = useRef(onRemoteBgmChange);
  const pendingQueueRef = useRef<PendingPageEvent[]>([]);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recentRemoteRef = useRef<Map<string, number>>(new Map());
  const enabledRef = useRef(enabled);
  const albumIdRef = useRef(albumId);

  useEffect(() => {
    onRemoteRef.current = onRemotePageChange;
  }, [onRemotePageChange]);

  useEffect(() => {
    onRemoteBgmRef.current = onRemoteBgmChange;
  }, [onRemoteBgmChange]);

  useEffect(() => {
    enabledRef.current = enabled;
    albumIdRef.current = albumId;
  }, [enabled, albumId]);

  const flushPending = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const queue = pendingQueueRef.current;
    while (queue.length > 0) {
      const evt = queue.shift()!;
      ws.send(JSON.stringify({ type: "page_change", page_index: evt.page_index }));
    }
    ws.send(JSON.stringify({ type: "bgm_request_state" }));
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
      flushPending();
    };

    ws.onclose = () => {
      setConnected(false);
      setPeers([]);
      setRemoteBgm(null);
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
        if (msg.type === "joined") {
          clientIdRef.current = msg.client_id;
        } else if (msg.type === "peers") {
          setPeers(msg.peers ?? []);
        } else if (msg.type === "page_change") {
          if (msg.client_id === clientIdRef.current) return;

          const dedupeKey = `${msg.client_id}:${msg.page_index}`;
          const now = Date.now();
          const last = recentRemoteRef.current.get(dedupeKey) ?? 0;
          if (now - last < PAGE_DEDUP_MS) return;
          recentRemoteRef.current.set(dedupeKey, now);

          const peer: PresencePeer = {
            client_id: msg.client_id,
            user_id: msg.user_id,
            nickname: msg.nickname,
            avatar_initial: msg.avatar_initial,
            page_index: msg.page_index,
          };
          setPeers((prev) => {
            const others = prev.filter((p) => p.client_id !== peer.client_id);
            return [...others, peer];
          });
          onRemoteRef.current?.(msg.page_index, peer);
        } else if (msg.type === "bgm_state") {
          if (msg.client_id === clientIdRef.current) return;
          const state: RemoteBgmState = {
            client_id: msg.client_id ?? null,
            nickname: msg.nickname ?? null,
            src: msg.src ?? null,
            playing: Boolean(msg.playing),
            currentTime: Number(msg.current_time ?? 0),
            updatedAt: Number(msg.updated_at ?? Date.now() / 1000),
          };
          setRemoteBgm(state);
          onRemoteBgmRef.current?.(state);
        }
      } catch {
        // ignore malformed messages
      }
    };
  }, [flushPending]);

  useEffect(() => {
    if (!enabled || !albumId) {
      wsRef.current?.close();
      wsRef.current = null;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      setConnected(false);
      setPeers([]);
      setRemoteBgm(null);
      pendingQueueRef.current = [];
      return;
    }

    connect();

    return () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [albumId, enabled, connect]);

  const broadcastPage = useCallback((spreadIndex: number) => {
    const payload = { type: "page_change", page_index: spreadIndex };
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    } else {
      pendingQueueRef.current.push({ page_index: spreadIndex, sent_at: Date.now() });
    }
  }, []);

  const broadcastBgm = useCallback(
    (state: { src: string | null; playing: boolean; currentTime: number }) => {
      const payload = {
        type: "bgm_sync",
        src: state.src,
        playing: state.playing,
        current_time: state.currentTime,
      };
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(payload));
      }
    },
    [],
  );

  return { peers, connected, broadcastPage, broadcastBgm, remoteBgm };
}

const SYNC_CONSENT_KEY = "stellar-presence-sync";

export function isPresenceSyncEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(SYNC_CONSENT_KEY) === "1";
  } catch {
    return false;
  }
}

export function setPresenceSyncEnabled(enabled: boolean) {
  try {
    localStorage.setItem(SYNC_CONSENT_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}
