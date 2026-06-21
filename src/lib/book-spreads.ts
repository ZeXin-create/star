import type { BookPage } from "@/types/book";

export interface BookSpread {
  left: BookPage | null;
  right: BookPage | null;
}

/** Build spread pairs from flat page list (cover = right-only first spread). */
export function buildSpreads(pages: BookPage[]): BookSpread[] {
  if (pages.length === 0) return [{ left: null, right: null }];

  const spreads: BookSpread[] = [];
  let i = 0;

  if (pages[0]?.isCover) {
    spreads.push({ left: null, right: pages[0] });
    i = 1;
  }

  while (i < pages.length) {
    spreads.push({
      left: pages[i] ?? null,
      right: pages[i + 1] ?? null,
    });
    i += 2;
  }

  return spreads;
}

/** Primary page index for share / API (right page preferred). */
export function spreadPrimaryPageIndex(pages: BookPage[], spreadIndex: number): number {
  const spreads = buildSpreads(pages);
  const spread = spreads[spreadIndex];
  if (!spread) return 0;

  if (spreadIndex === 0 && pages[0]?.isCover) return 0;

  const base = pages[0]?.isCover ? 1 : 0;
  const idx = base + spreadIndex * 2;
  if (spread.right) {
    const rightIdx = pages.findIndex((p) => p.id === spread.right!.id);
    if (rightIdx >= 0) return rightIdx;
  }
  if (spread.left) {
    const leftIdx = pages.findIndex((p) => p.id === spread.left!.id);
    if (leftIdx >= 0) return leftIdx;
  }
  return idx;
}

export function spreadPrimaryPage(
  pages: BookPage[],
  spreadIndex: number,
): BookPage | undefined {
  const spreads = buildSpreads(pages);
  const spread = spreads[spreadIndex];
  if (!spread) return undefined;
  return spread.right ?? spread.left ?? undefined;
}

/** Map flat page index to spread index (for share deep links). */
export function spreadIndexFromPageIndex(pages: BookPage[], pageIndex: number): number {
  const spreads = buildSpreads(pages);
  const clamped = Math.max(0, Math.min(pageIndex, pages.length - 1));
  const target = pages[clamped];
  if (!target) return 0;

  for (let i = 0; i < spreads.length; i++) {
    const spread = spreads[i];
    if (spread.left?.id === target.id || spread.right?.id === target.id) {
      return i;
    }
  }
  return 0;
}
