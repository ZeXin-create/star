"use client";

import { useCallback, useRef, useState } from "react";
import { getToken } from "@/lib/api";
import { computeFileMd5 } from "@/lib/file-hash";
import { enqueueUpload } from "@/lib/offline-queue";
import { hapticSuccess } from "@/lib/haptic";
import { btnSecondary, glassCardStatic } from "@/lib/ui";
import { stellarToast } from "@/lib/toast";
import UploadStarStream, {
  type UploadStarStreamHandle,
} from "@/components/UploadStarStream";
import UploadConfetti from "@/components/UploadConfetti";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { hasCelebratedFirstUpload, markFirstUploadCelebrated } from "@/lib/celebration";

const MAGNETIC_EDGE = 52;

interface PhotoUploaderProps {
  albumId: string;
  onUploadComplete?: () => void;
  onDuplicatePhoto?: (photoId: string) => void;
  maxBatch?: number;
}

function uploadSingleFile(
  albumId: string,
  file: File,
  contentHash: string,
  onProgress: (ratio: number) => void,
): Promise<{ ok: boolean; duplicatePhotoId?: string; status: number }> {
  return new Promise((resolve) => {
    const formData = new FormData();
    formData.append("files", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/albums/${albumId}/photos`);

    const token = getToken();
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    if (contentHash) {
      xhr.setRequestHeader("X-Content-Hash", contentHash);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded / event.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 409) {
        try {
          const body = JSON.parse(xhr.responseText) as {
            detail?: { photo_id?: string };
          };
          resolve({
            ok: false,
            duplicatePhotoId: body.detail?.photo_id,
            status: 409,
          });
          return;
        } catch {
          // fall through
        }
      }
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
      });
    };
    xhr.onerror = () => resolve({ ok: false, status: 0 });
    xhr.send(formData);
  });
}

export default function PhotoUploader({
  albumId,
  onUploadComplete,
  onDuplicatePhoto,
  maxBatch = 20,
}: PhotoUploaderProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const starStreamRef = useRef<UploadStarStreamHandle>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [magnetic, setMagnetic] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadLabel, setUploadLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [retryQueue, setRetryQueue] = useState<File[] | null>(null);

  const updateDragState = useCallback((clientX: number, clientY: number) => {
    const rect = zoneRef.current?.getBoundingClientRect();
    if (!rect) return;
    const edgeDist = Math.min(
      clientX - rect.left,
      rect.right - clientX,
      clientY - rect.top,
      rect.bottom - clientY,
    );
    setMagnetic(edgeDist >= 0 && edgeDist < MAGNETIC_EDGE);
  }, []);

  const uploadFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files).slice(0, maxBatch);
      if (fileArray.length === 0) return;

      setIsUploading(true);
      setError(null);
      setRetryQueue(null);
      setProgress(0);
      setUploadLabel(
        formatMessage(t("photo.uploadProgress"), { current: 0, total: fileArray.length }),
      );

      let successCount = 0;
      let failMessage: string | null = null;
      let failedAt = -1;

      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        setUploadLabel(
          formatMessage(t("photo.uploadProgress"), {
            current: i + 1,
            total: fileArray.length,
          }),
        );

        if (!navigator.onLine) {
          const hash = await computeFileMd5(file);
          await enqueueUpload(albumId, file, hash);
          successCount += 1;
          starStreamRef.current?.launch();
          continue;
        }

        const hash = await computeFileMd5(file);
        const result = await uploadSingleFile(albumId, file, hash, (ratio) => {
          const base = i / fileArray.length;
          const slice = 1 / fileArray.length;
          setProgress(Math.round((base + ratio * slice) * 100));
        });

        if (result.ok) {
          successCount += 1;
          starStreamRef.current?.launch();
        } else if (result.status === 409 && result.duplicatePhotoId) {
          stellarToast.info(t("photo.uploadDuplicate"));
          onDuplicatePhoto?.(result.duplicatePhotoId);
          continue;
        } else if (result.status === 0) {
          await enqueueUpload(albumId, file, hash);
          successCount += 1;
          starStreamRef.current?.launch();
        } else {
          failMessage = formatMessage(t("photo.uploadFailNth"), { n: i + 1 });
          failedAt = i;
          break;
        }
      }

      setIsUploading(false);
      setProgress(0);
      setUploadLabel("");

      if (successCount > 0) {
        hapticSuccess();
        stellarToast.uploadSuccess();
        if (!hasCelebratedFirstUpload()) {
          markFirstUploadCelebrated();
          setShowConfetti(true);
        }
        onUploadComplete?.();
        if (inputRef.current) inputRef.current.value = "";
      }

      if (failMessage && failedAt >= 0) {
        setError(failMessage);
        setRetryQueue(fileArray.slice(failedAt));
      } else if (successCount === 0 && fileArray.length > 0) {
        setError(t("photo.uploadFailed"));
        setRetryQueue(fileArray);
      }
    },
    [albumId, maxBatch, onDuplicatePhoto, onUploadComplete, t],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      setMagnetic(false);
      if (!isUploading) void uploadFiles(e.dataTransfer.files);
    },
    [isUploading, uploadFiles],
  );

  return (
    <div className="w-full">
      <UploadStarStream ref={starStreamRef} />
      <UploadConfetti active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div
        ref={zoneRef}
        role="button"
        tabIndex={0}
        onClick={() => !isUploading && inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && !isUploading && inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDragging(true);
          updateDragState(e.clientX, e.clientY);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
          updateDragState(e.clientX, e.clientY);
        }}
        onDragLeave={(e) => {
          const related = e.relatedTarget as Node | null;
          if (related && zoneRef.current?.contains(related)) return;
          setIsDragging(false);
          setMagnetic(false);
        }}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 transition duration-300 ${glassCardStatic} ${
          isDragging
            ? magnetic
              ? "upload-zone-magnetic border-amber-400/70 bg-amber-500/10"
              : "nebula-vortex border-violet-400/60 bg-violet-500/10"
            : "border-white/15 hover:border-white/25 hover:bg-white/12"
        } ${isUploading ? "pointer-events-none opacity-80" : ""}`}
      >
        <span className={`mb-2 text-3xl ${isUploading ? "animate-pulse" : ""}`}>✦</span>
        <p className="text-sm text-fg-muted">
          {isUploading ? uploadLabel || `上传中 ${progress}%` : t("photo.uploadHint")}
        </p>
        <p className="mt-1 text-xs text-fg-subtle">
          {formatMessage(t("photo.uploadFormats"), { max: maxBatch })}
        </p>

        {isUploading && (
          <div className="mt-4 h-2 w-full max-w-xs overflow-hidden rounded-full bg-white/10 shadow-inner">
            <div
              className="progress-bar-glow h-full rounded-full transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/heic,image/webp"
        multiple
        className="hidden"
        disabled={isUploading}
        onChange={(e) => e.target.files && void uploadFiles(e.target.files)}
      />

      {error && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p className="text-sm text-danger">{error}</p>
          {retryQueue && retryQueue.length > 0 && (
            <button
              type="button"
              disabled={isUploading}
              onClick={() => void uploadFiles(retryQueue)}
              className={`${btnSecondary} !px-3 !py-1 !text-xs`}
            >
              {formatMessage(t("photo.retryUpload"), { count: retryQueue.length })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
