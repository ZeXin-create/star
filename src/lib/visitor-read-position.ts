const KEY_PREFIX = "stellar-read:";

export function readPositionKey(shareId: string, visitorKey: string): string {
  return `${KEY_PREFIX}${shareId}:${visitorKey}`;
}

export function getLastReadSpread(shareId: string, visitorKey: string): number | null {
  if (typeof window === "undefined" || !visitorKey) return null;
  try {
    const raw = localStorage.getItem(readPositionKey(shareId, visitorKey));
    if (raw == null) return null;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

export function saveLastReadSpread(
  shareId: string,
  visitorKey: string,
  spreadIndex: number,
): void {
  if (typeof window === "undefined" || !visitorKey) return;
  try {
    localStorage.setItem(readPositionKey(shareId, visitorKey), String(spreadIndex));
  } catch {
    // ignore quota
  }
}

/** Parse `#page=N` (1-based) to 0-based page index. */
export function parsePageHash(): number | null {
  if (typeof window === "undefined") return null;
  const match = window.location.hash.match(/^#page=(\d+)$/i);
  if (!match) return null;
  const n = Number.parseInt(match[1], 10);
  return Number.isFinite(n) && n > 0 ? n - 1 : null;
}
