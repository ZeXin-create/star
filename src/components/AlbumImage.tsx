"use client";

import Image from "next/image";
import { ImageOff, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { assetUrl, SERVER_API_BASE } from "@/lib/api";
import { ALBUM_IMAGE_SIZES, type AlbumImageSizePreset } from "@/lib/photo-display";
import StardustImagePlaceholder from "@/components/StardustImagePlaceholder";

const API_HOST =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL
    ? new URL(process.env.NEXT_PUBLIC_API_URL).host
    : new URL(SERVER_API_BASE).host;

function isBackendAsset(url: string): boolean {
  if (url.startsWith("/uploads") || url.includes("/uploads/")) return true;
  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(url, window.location.origin);
      if (parsed.pathname.startsWith("/uploads")) return true;
      return parsed.host === window.location.host;
    } catch {
      return false;
    }
  }
  try {
    const host = new URL(url).host;
    return host === API_HOST || host === "localhost:8000" || host === "127.0.0.1:8000";
  } catch {
    return false;
  }
}

interface AlbumImageProps {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  sizePreset?: AlbumImageSizePreset;
  priority?: boolean;
}

export default function AlbumImage({
  src,
  alt,
  className = "",
  fill,
  width,
  height,
  sizes,
  sizePreset = "grid",
  priority = false,
}: AlbumImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const [dispersing, setDispersing] = useState(false);
  const url = assetUrl(src);
  const bypassOptimizer = isBackendAsset(url);
  const resolvedSizes = sizes ?? ALBUM_IMAGE_SIZES[sizePreset];

  const handleLoad = useCallback(() => {
    setLoaded(true);
    setDispersing(true);
    setTimeout(() => setShowPlaceholder(false), 480);
  }, []);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
    setShowPlaceholder(true);
    setDispersing(false);
  }, [url]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-indigo-950/80 via-purple-950/60 to-slate-950/80 text-fg-subtle ${
          fill ? "absolute inset-0" : ""
        } ${className}`}
      >
        <Sparkles className="h-5 w-5 text-accent/40" strokeWidth={1.5} />
        <ImageOff className="h-4 w-4" strokeWidth={1.5} />
      </div>
    );
  }

  const wrapperClass = fill
    ? "absolute inset-0 overflow-hidden"
    : "relative aspect-square w-full max-w-full overflow-hidden";

  const imageClass = `h-full w-full object-cover transition-[opacity,filter] duration-700 ease-out ${
    loaded ? "album-image-sharp opacity-100" : "album-image-blur opacity-90"
  } ${className}`;

  if (fill) {
    return (
      <div className={wrapperClass}>
        {showPlaceholder && (
          <StardustImagePlaceholder dispersing={dispersing} className="z-[1]" />
        )}
        <Image
          src={url}
          alt={alt}
          fill
          sizes={resolvedSizes}
          priority={priority}
          unoptimized={bypassOptimizer}
          className={imageClass}
          onLoad={handleLoad}
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div className={wrapperClass} style={{ width, height }}>
      {showPlaceholder && (
        <StardustImagePlaceholder dispersing={dispersing} className="z-[1]" />
      )}
      <Image
        src={url}
        alt={alt}
        width={width ?? 160}
        height={height ?? 160}
        sizes={resolvedSizes}
        priority={priority}
        unoptimized={bypassOptimizer}
        className={imageClass}
        onLoad={handleLoad}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
