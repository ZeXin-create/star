"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/components/I18nProvider";
import { listCachedAlbumIds } from "@/lib/offline-album-cache";

/** Slim top banner when offline — does not block the full screen. */
export default function OfflineOverlay() {
  const t = useT();
  const pathname = usePathname();
  const [offline, setOffline] = useState(false);
  const [hasCache, setHasCache] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);

    const onOffline = () => {
      setOffline(true);
      setDismissed(false);
    };
    const onOnline = () => {
      setOffline(false);
      setDismissed(false);
    };

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  useEffect(() => {
    if (!offline) return;
    void listCachedAlbumIds().then((ids) => setHasCache(ids.length > 0));
  }, [offline, pathname]);

  const retry = useCallback(() => {
    if (navigator.onLine) {
      window.location.reload();
    }
  }, []);

  if (!offline || dismissed) return null;

  const onAlbumOrDashboard =
    pathname.startsWith("/album/") ||
    pathname === "/dashboard" ||
    pathname.startsWith("/share/");

  const showCacheHint = hasCache && onAlbumOrDashboard;

  return (
    <div
      className="fixed left-0 right-0 top-0 z-[250] flex items-center justify-between gap-3 border-b border-amber-400/25 bg-amber-950/90 px-4 py-2.5 backdrop-blur-md safe-top"
      role="status"
      aria-live="polite"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-amber-100">{t("offline.bannerTitle")}</p>
        <p className="truncate text-xs text-amber-100/70">
          {showCacheHint ? t("offline.bannerCacheHint") : t("offline.bannerDesc")}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={retry}
          className="rounded-full border border-amber-400/30 px-3 py-1 text-xs text-amber-100 hover:bg-amber-400/10"
        >
          {t("offline.retry")}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-full px-2 py-1 text-xs text-amber-100/70 hover:text-amber-100"
          aria-label={t("common.close")}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
