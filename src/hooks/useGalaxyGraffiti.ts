"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getToken, getWsApiBase } from "@/lib/api";
const MAX_RECONNECT_DELAY = 15_000;

export interface GraffitiPoint3 {
  x: number;
  y: number;
  z: number;
}

export interface GraffitiTrail {
  trail_id: string;
  client_id: string;
  nickname: string;
  points: GraffitiPoint3[];
  created_at: number;
}

function releaseWebSocket(ws: WebSocket) {
  ws.onopen = null;
  ws.onclose = null;
  ws.onmessage = null;
  ws.onerror = null;
  if (ws.readyState === WebSocket.OPEN) {
    ws.close();
  } else if (ws.readyState === WebSocket.CONNECTING) {
    // Avoid "closed before the connection is established" in React Strict Mode.
    ws.onopen = () => ws.close();
  }
}

export function useGalaxyGraffiti(enabled: boolean) {
  const [trails, setTrails] = useState<GraffitiTrail[]>([]);
  const [connected, setConnected] = useState(false);
  const [clientId, setClientId] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enabledRef = useRef(enabled);
  const connectGenRef = useRef(0);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const connect = useCallback(() => {
    if (!enabledRef.current) return;

    const token = getToken();
    const wsUrl = getWsApiBase().replace(/^http/, "ws");
    const qs = token ? `?token=${encodeURIComponent(token)}` : "";
    const gen = ++connectGenRef.current;
    const ws = new WebSocket(`${wsUrl}/ws/galaxy/graffiti${qs}`);
    wsRef.current = ws;

    ws.onopen = () => {
      if (gen !== connectGenRef.current) {
        ws.close();
        return;
      }
      reconnectRef.current = 0;
      setConnected(true);
    };

    ws.onmessage = (evt) => {
      if (gen !== connectGenRef.current) return;
      try {
        const msg = JSON.parse(evt.data as string) as {
          type: string;
          trails?: GraffitiTrail[];
          trail?: GraffitiTrail;
          trail_ids?: string[];
          client_id?: string;
        };

        if (msg.type === "snapshot") {
          setTrails(msg.trails ?? []);
          if (msg.client_id) setClientId(msg.client_id);
        } else if (msg.type === "trail_added" && msg.trail) {
          setTrails((prev) => [...prev, msg.trail!]);
        } else if (msg.type === "trails_expired" && msg.trail_ids) {
          const expired = new Set(msg.trail_ids);
          setTrails((prev) => prev.filter((t) => !expired.has(t.trail_id)));
        }
      } catch {
        /* ignore malformed */
      }
    };

    ws.onclose = () => {
      if (gen !== connectGenRef.current) return;
      setConnected(false);
      wsRef.current = null;
      if (!enabledRef.current) return;
      const delay = Math.min(1000 * 2 ** reconnectRef.current, MAX_RECONNECT_DELAY);
      reconnectRef.current += 1;
      reconnectTimerRef.current = setTimeout(connect, delay);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      connectGenRef.current += 1;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) releaseWebSocket(ws);
      setConnected(false);
      return;
    }

    connect();
    return () => {
      connectGenRef.current += 1;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) releaseWebSocket(ws);
    };
  }, [enabled, connect]);

  const sendTrail = useCallback((points: GraffitiPoint3[]) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || points.length < 2) return;
    ws.send(JSON.stringify({ type: "draw_trail", points }));
  }, []);

  return { trails, connected, clientId, sendTrail };
}
