"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { assetUrl } from "@/lib/api";
import {
  ALBUM_MORPH_EVENT,
  markMorphActive,
  prefersReducedMotion,
  type AlbumMorphDetail,
  type AlbumMorphRect,
} from "@/lib/shared-album-transition";

const DURATION_MS = 560;

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeOut(t: number) {
  return 1 - (1 - t) ** 3;
}

interface FlightState extends AlbumMorphDetail {
  toRect: AlbumMorphRect;
}

export default function SharedAlbumMorph() {
  const router = useRouter();
  const [flight, setFlight] = useState<FlightState | null>(null);
  const rafRef = useRef(0);
  const startRef = useRef(0);
  const navigatedRef = useRef(false);
  const [progress, setProgress] = useState(0);

  const finish = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    markMorphActive(false);
    setFlight(null);
    setProgress(0);
    navigatedRef.current = false;
    window.dispatchEvent(new CustomEvent("stellar:album-morph-end"));
  }, []);

  useEffect(() => {
    const onMorph = (event: Event) => {
      const detail = (event as CustomEvent<AlbumMorphDetail>).detail;
      if (!detail) return;

      if (prefersReducedMotion()) {
        markMorphActive(false);
        router.push(detail.href);
        return;
      }

      const bookTarget =
        detail.direction === "enter"
          ? {
              top:
                (window.innerHeight - Math.min(window.innerWidth * 0.9, 720) * 0.625) /
                  2 +
                24,
              left: (window.innerWidth - Math.min(window.innerWidth * 0.9, 720)) / 2,
              width: Math.min(window.innerWidth * 0.9, 720),
              height: Math.min(window.innerWidth * 0.9, 720) * 0.625,
            }
          : (detail.targetRect ?? detail.fromRect);

      markMorphActive(true);
      navigatedRef.current = false;
      startRef.current = performance.now();
      setFlight({ ...detail, toRect: bookTarget });
      setProgress(0);
    };

    window.addEventListener(ALBUM_MORPH_EVENT, onMorph);
    return () => window.removeEventListener(ALBUM_MORPH_EVENT, onMorph);
  }, [router]);

  useEffect(() => {
    if (!flight) return;

    const from = flight.fromRect;
    const to = flight.toRect;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startRef.current) / DURATION_MS);
      const eased = easeOut(t);
      setProgress(eased);

      if (flight.direction === "enter" && t > 0.42 && !navigatedRef.current) {
        navigatedRef.current = true;
        router.push(flight.href);
      }

      if (flight.direction === "exit" && t > 0.08 && !navigatedRef.current) {
        navigatedRef.current = true;
        router.push(flight.href);
      }

      if (t >= 1) {
        finish();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [flight, finish, router]);

  if (!flight) return null;

  const from = flight.fromRect;
  const to = flight.toRect;
  const t = progress;

  const style: React.CSSProperties = {
    top: lerp(from.top, to.top, t),
    left: lerp(from.left, to.left, t),
    width: lerp(from.width, to.width, t),
    height: lerp(from.height, to.height, t),
    borderRadius: `${lerp(16, 12, t)}px`,
    opacity: flight.direction === "exit" && t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1,
  };

  return (
    <div
      className="shared-album-morph-layer pointer-events-none fixed inset-0 z-[180]"
      aria-hidden
    >
      <div
        className="shared-album-morph-fly absolute overflow-hidden shadow-2xl"
        style={style}
      >
        {flight.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={assetUrl(flight.coverUrl)}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-950 to-purple-950 text-3xl text-fg-subtle">
            ✦
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#030014]/80 via-transparent to-transparent" />
      </div>
    </div>
  );
}
