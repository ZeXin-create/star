/** Public marketing links — optional via env. */

export function getDemoSharePath(): string | null {
  const id = process.env.NEXT_PUBLIC_DEMO_SHARE_ID?.trim();
  return id ? `/share/${id}` : null;
}

export function getGithubUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_GITHUB_URL?.trim();
  return url || null;
}

export const SUPPORT_EMAIL = "hello@stellar-memories.app";
