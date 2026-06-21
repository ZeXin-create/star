const READ_KEY_PREFIX = "stellar-stars-read-";

export function getStarsLastReadAt(albumId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(`${READ_KEY_PREFIX}${albumId}`);
  } catch {
    return null;
  }
}

export function markStarsRead(albumId: string, latestCreatedAt: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${READ_KEY_PREFIX}${albumId}`, latestCreatedAt);
  } catch {
    // ignore
  }
}

export function countUnreadStars(
  albumId: string,
  stars: { created_at: string }[],
): number {
  const lastRead = getStarsLastReadAt(albumId);
  if (!lastRead) return stars.length;
  return stars.filter((s) => s.created_at > lastRead).length;
}

export function isStarUnread(albumId: string, createdAt: string): boolean {
  const lastRead = getStarsLastReadAt(albumId);
  if (!lastRead) return true;
  return createdAt > lastRead;
}
