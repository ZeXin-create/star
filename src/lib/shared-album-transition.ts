import { getReducedMotionPreference } from "@/hooks/useReducedMotion";

export const ALBUM_MORPH_EVENT = "stellar:album-morph";
export const ALBUM_MORPH_ACTIVE_KEY = "stellar-album-morph-active";

export interface AlbumMorphRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface AlbumMorphDetail {
  albumId: string;
  coverUrl: string | null;
  fromRect: AlbumMorphRect;
  direction: "enter" | "exit";
  targetRect?: AlbumMorphRect;
  href: string;
}

export function dispatchAlbumMorph(detail: AlbumMorphDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ALBUM_MORPH_EVENT, { detail }));
}

export function markMorphActive(active: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (active) {
      sessionStorage.setItem(ALBUM_MORPH_ACTIVE_KEY, "1");
    } else {
      sessionStorage.removeItem(ALBUM_MORPH_ACTIVE_KEY);
    }
  } catch {
    // ignore
  }
}

export function isMorphActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(ALBUM_MORPH_ACTIVE_KEY) === "1";
  } catch {
    return false;
  }
}

export function getBookTargetRect(): AlbumMorphRect {
  const el = document.getElementById("album-book-stage");
  if (el) {
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, width: r.width, height: r.height };
  }

  const width = Math.min(window.innerWidth * 0.9, 720);
  const height = width * 0.625;
  return {
    top: (window.innerHeight - height) / 2 + 24,
    left: (window.innerWidth - width) / 2,
    width,
    height,
  };
}

export function prefersReducedMotion(): boolean {
  return getReducedMotionPreference();
}
