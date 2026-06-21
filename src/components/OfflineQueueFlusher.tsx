"use client";

import { useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { flushOfflineQueue } from "@/lib/offline-queue";
import { stellarToast } from "@/lib/toast";

export default function OfflineQueueFlusher() {
  useEffect(() => {
    const flush = async () => {
      if (!navigator.onLine) return;
      const count = await flushOfflineQueue(async (path, options) => {
        const { error, status } = await apiFetch(path, options);
        return { ok: !error && status > 0 && status < 500 };
      });
      if (count > 0) {
        stellarToast.info(`已恢复 ${count} 个操作`);
      }
    };

    void flush();

    const onOnline = () => {
      void flush();
    };

    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return null;
}
