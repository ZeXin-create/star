import { getShareUrl } from "@/lib/api";
import type { Locale } from "@/lib/i18n";

export function buildShareCopyText(
  shareId: string,
  albumName: string,
  locale: Locale = "zh",
  pageIndex?: number,
): string {
  const url =
    pageIndex != null
      ? `${getShareUrl(shareId)}#page=${pageIndex + 1}`
      : getShareUrl(shareId);

  if (locale === "en") {
    return [
      `✦ ${albumName} — Stellar Memories`,
      "Every page holds a star from our story.",
      url,
    ].join("\n");
  }

  return [`✦ ${albumName} · 星忆录`, "翻开书页，每一颗星星都是我们的瞬间。", url].join(
    "\n",
  );
}
