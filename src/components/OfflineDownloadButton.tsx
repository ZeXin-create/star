"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useT } from "@/components/I18nProvider";
import type { AlbumDetail, PhotoItem } from "@/lib/api";
import { downloadAlbumForOffline, listPinnedAlbumIds } from "@/lib/offline-album-cache";
import { stellarToast } from "@/lib/toast";
import { btnSecondary } from "@/lib/ui";

interface OfflineDownloadButtonProps {
  albumId: string;
  album: AlbumDetail;
  photos: PhotoItem[];
  className?: string;
}

export default function OfflineDownloadButton({
  albumId,
  album,
  photos,
  className = "",
}: OfflineDownloadButtonProps) {
  const t = useT();
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    void listPinnedAlbumIds().then((ids) => setPinned(ids.includes(albumId)));
  }, [albumId]);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setProgress({ done: 0, total: 1 });
    try {
      await downloadAlbumForOffline(albumId, album, photos, (done, total) => {
        setProgress({ done, total });
      });
      setPinned(true);
      stellarToast.info(t("offline.downloadDone"));
    } catch {
      stellarToast.error(t("offline.downloadFailed"));
    } finally {
      setDownloading(false);
      setProgress(null);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={downloading || photos.length === 0}
      className={`${btnSecondary} inline-flex items-center gap-2 !text-xs ${className}`}
      title={t("offline.downloadHint")}
    >
      <Download className="h-4 w-4" strokeWidth={2} />
      {downloading && progress
        ? `${Math.round((progress.done / Math.max(progress.total, 1)) * 100)}%`
        : pinned
          ? t("offline.downloaded")
          : t("offline.download")}
    </button>
  );
}
