"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import {
  dispatchAlbumMorph,
  getBookTargetRect,
  prefersReducedMotion,
  type AlbumMorphRect,
} from "@/lib/shared-album-transition";

const CARD_RECT_PREFIX = "stellar-card-rect-";

interface AlbumBackLinkProps {
  albumId: string;
  coverUrl: string | null;
  className?: string;
  children: React.ReactNode;
}

function readStoredCardRect(albumId: string): AlbumMorphRect | undefined {
  try {
    const raw = sessionStorage.getItem(`${CARD_RECT_PREFIX}${albumId}`);
    if (!raw) return undefined;
    return JSON.parse(raw) as AlbumMorphRect;
  } catch {
    return undefined;
  }
}

export function storeCardRect(albumId: string, rect: AlbumMorphRect) {
  try {
    sessionStorage.setItem(`${CARD_RECT_PREFIX}${albumId}`, JSON.stringify(rect));
  } catch {
    // ignore
  }
}

export default function AlbumBackLink({
  albumId,
  coverUrl,
  className,
  children,
}: AlbumBackLinkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const bookEl = document.getElementById("album-book-stage");
    const fromRect = bookEl
      ? (() => {
          const r = bookEl.getBoundingClientRect();
          return { top: r.top, left: r.left, width: r.width, height: r.height };
        })()
      : getBookTargetRect();

    const targetRect = readStoredCardRect(albumId);

    if (prefersReducedMotion() || !targetRect) {
      return;
    }

    e.preventDefault();
    dispatchAlbumMorph({
      albumId,
      coverUrl,
      fromRect,
      targetRect,
      direction: "exit",
      href: "/dashboard",
    });
  };

  return (
    <Link href="/dashboard" className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}

export function useAlbumCardNavigate(albumId: string, coverUrl: string | null) {
  const router = useRouter();

  return (e: MouseEvent<HTMLAnchorElement>, cardEl: HTMLElement | null) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    if (!cardEl || prefersReducedMotion()) {
      router.push(`/album/${albumId}`);
      return;
    }

    e.preventDefault();
    const r = cardEl.getBoundingClientRect();
    const fromRect = { top: r.top, left: r.left, width: r.width, height: r.height };
    storeCardRect(albumId, fromRect);

    dispatchAlbumMorph({
      albumId,
      coverUrl,
      fromRect,
      direction: "enter",
      href: `/album/${albumId}`,
    });
  };
}
