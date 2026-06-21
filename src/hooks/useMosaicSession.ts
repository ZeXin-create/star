"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchAlbumMosaic,
  fetchShareMosaic,
  mosaicWsUrl,
  type MosaicCell,
  type MosaicSession,
} from "@/lib/mosaic-api";

const MAX_RECONNECT_DELAY = 15_000;

function mergeCell(
  prev: MosaicSession,
  cell: MosaicCell,
  imageUrl?: string | null,
): MosaicSession {
  const exists = prev.cells.some((c) => c.cell_index === cell.cell_index);
  const cells = exists
    ? prev.cells.map((c) => (c.cell_index === cell.cell_index ? cell : c))
    : [...prev.cells, cell].sort((a, b) => a.cell_index - b.cell_index);
  return {
    ...prev,
    cells,
    filled_count: cells.length,
    fill_ratio: cells.length / prev.cell_count,
    image_url: imageUrl ?? prev.image_url,
  };
}

export function useMosaicSession(
  albumId: string | null,
  options?: { shareId?: string; enabled?: boolean },
) {
  const enabled = options?.enabled !== false && !!albumId;
  const shareId = options?.shareId;
  const [mosaic, setMosaic] = useState<MosaicSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [recentCell, setRecentCell] = useState<MosaicCell | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reload = useCallback(async () => {
    if (!albumId) return;
    setLoading(true);
    setError(null);
    try {
      const data =
        shareId && !shareId.startsWith("auth:")
          ? await fetchShareMosaic(shareId)
          : await fetchAlbumMosaic(albumId);
      setMosaic(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [albumId, shareId]);

  useEffect(() => {
    if (!enabled) return;
    void reload();
  }, [enabled, reload]);

  const connect = useCallback(() => {
    if (!enabled || !albumId) return;

    const ws = new WebSocket(mosaicWsUrl(albumId, shareId));
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectRef.current = 0;
      setConnected(true);
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data as string) as {
          type: string;
          mosaic?: MosaicSession;
          cell?: MosaicCell;
          image_url?: string | null;
        };
        if (msg.type === "snapshot" && msg.mosaic) {
          setMosaic(msg.mosaic);
        } else if (msg.type === "cell_placed" && msg.cell) {
          setMosaic((prev) => (prev ? mergeCell(prev, msg.cell!, msg.image_url) : prev));
          setRecentCell(msg.cell);
          window.setTimeout(() => setRecentCell(null), 1200);
        }
      } catch {
        /* ignore */
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (!enabled) return;
      const delay = Math.min(1000 * 2 ** reconnectRef.current, MAX_RECONNECT_DELAY);
      reconnectRef.current += 1;
      reconnectTimerRef.current = setTimeout(connect, delay);
    };
  }, [albumId, enabled, shareId]);

  useEffect(() => {
    if (!enabled) {
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
      return;
    }
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [enabled, connect]);

  return {
    mosaic,
    loading,
    error,
    connected,
    recentCell,
    reload,
    setMosaic,
  };
}
