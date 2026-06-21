import { getStoredLocale, type Locale } from "@/lib/i18n";
import { romanticErrorMessage } from "@/lib/error-messages";
import { enqueueRequest, isMutatingMethod } from "@/lib/offline-queue";

export const SERVER_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "stellar_token";
const REFRESH_TOKEN_KEY = "stellar_refresh_token";
const API_TIMEOUT_MS = 15_000;

/** Browser uses same-origin /api proxy; SSR/server keeps direct backend URL. */
export function getApiBase(): string {
  if (typeof window !== "undefined") return "";
  return SERVER_API_BASE;
}

/** Direct backend origin for WebSockets (Next rewrites do not proxy WS). */
export function getWsApiBase(): string {
  return SERVER_API_BASE.replace(/\/$/, "");
}

/** Browser: same-origin path; server: full backend URL. */
export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBase();
  return base ? `${base}${normalized}` : normalized;
}

let authSessionEpoch = 0;

/** Bumps when tokens change so in-flight /me requests cannot clear a new session. */
export function bumpAuthSession(): void {
  authSessionEpoch += 1;
}

export function getAuthSessionEpoch(): number {
  return authSessionEpoch;
}

let refreshInFlight: Promise<boolean> | null = null;

function parseError(json: unknown, status: number, locale: Locale): string {
  const detail = (json as { detail?: unknown })?.detail;
  if (typeof detail === "string") {
    return romanticErrorMessage(status, detail, locale);
  }
  if (Array.isArray(detail) && detail[0]?.msg) {
    return romanticErrorMessage(status, detail[0].msg as string, locale);
  }
  return romanticErrorMessage(status, null, locale);
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function setRefreshToken(token: string) {
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function setAuthTokens(access: string, refresh?: string) {
  bumpAuthSession();
  setToken(access);
  if (refresh) setRefreshToken(refresh);
}

export function clearToken() {
  bumpAuthSession();
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function getAppUrl(): string {
  if (typeof window !== "undefined") {
    return process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function getShareUrl(shareId: string): string {
  return `${getAppUrl()}/share/${shareId}`;
}

export function assetUrl(path: string): string {
  if (path.startsWith("http")) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  // Browser: same-origin /uploads via Next rewrite — avoids WebGL CORS
  if (typeof window !== "undefined" && normalized.startsWith("/uploads")) {
    return normalized;
  }
  return `${getApiBase() || SERVER_API_BASE}${normalized}`;
}

async function tryRefreshToken(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;

  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${getApiBase()}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        clearToken();
        return false;
      }
      const data = json as { token?: string; refresh_token?: string };
      if (!data.token) {
        clearToken();
        return false;
      }
      setAuthTokens(data.token, data.refresh_token);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function fetchWithTimeout(url: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
  retried = false,
): Promise<{ data: T | null; error: string | null; status: number; queued?: boolean }> {
  const token = getToken();
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
  if (
    isOffline &&
    isMutatingMethod(options.method) &&
    !(options.body instanceof FormData)
  ) {
    const headerObj: Record<string, string> = {};
    headers.forEach((v, k) => {
      headerObj[k] = v;
    });
    await enqueueRequest(path, {
      ...options,
      headers: headerObj,
      body: typeof options.body === "string" ? options.body : undefined,
    });
    return { data: null, error: null, status: 0, queued: true };
  }

  try {
    const res = await fetchWithTimeout(`${getApiBase()}${path}`, { ...options, headers });
    const json = await res.json().catch(() => ({}));

    if (res.status === 401 && !retried && !path.startsWith("/api/auth/")) {
      const refreshed = await tryRefreshToken();
      if (refreshed) {
        return apiFetch<T>(path, options, true);
      }
    }

    if (!res.ok) {
      const locale = getStoredLocale();
      const detail = (json as { detail?: unknown })?.detail;
      if (
        res.status === 409 &&
        detail &&
        typeof detail === "object" &&
        "message" in detail
      ) {
        return {
          data: json as T,
          error: String((detail as { message: string }).message),
          status: res.status,
        };
      }
      return {
        data: null,
        error: parseError(json, res.status, locale),
        status: res.status,
      };
    }

    return { data: json as T, error: null, status: res.status };
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === "AbortError";
    if (
      typeof navigator !== "undefined" &&
      !navigator.onLine &&
      isMutatingMethod(options.method) &&
      !(options.body instanceof FormData)
    ) {
      const headerObj: Record<string, string> = {};
      headers.forEach((v, k) => {
        headerObj[k] = v;
      });
      await enqueueRequest(path, {
        ...options,
        headers: headerObj,
        body: typeof options.body === "string" ? options.body : undefined,
      });
      return { data: null, error: null, status: 0, queued: true };
    }
    const locale = getStoredLocale();
    return {
      data: null,
      error: aborted
        ? locale === "en"
          ? "Request timed out — is the API server running?"
          : "请求超时，请确认后端 API 已启动（npm run dev:api）"
        : romanticErrorMessage(0, null, locale),
      status: 0,
    };
  }
}

export interface AuthUser {
  id: string;
  username: string | null;
  email: string | null;
  nickname: string | null;
  birthday?: string | null;
  role: string;
  is_paid: boolean;
}

export interface AlbumSummary {
  id: string;
  name: string;
  cover_photo_url: string | null;
  preview_photo_url?: string | null;
  star_sentence: string | null;
  share_id: string;
  photo_count: number;
  created_at: string;
  is_partner?: boolean;
}

export interface AlbumDetail {
  id: string;
  name: string;
  star_sentence: string | null;
  star_sentence_en?: string | null;
  share_id: string;
  theme_type: string;
  bgm_url: string | null;
  is_public: boolean;
  cover_photo_url: string | null;
  partner_user_id: string | null;
  partner_nickname?: string | null;
  invite_code?: string | null;
  is_owner?: boolean;
  anniversary_date?: string | null;
  partner_birthday?: string | null;
  meeting_location?: string | null;
  has_constellation?: boolean;
  mosaic_enabled?: boolean;
  mosaic_closed_at?: string | null;
  mosaic_image_url?: string | null;
  mosaic_fill_ratio?: number;
}

export interface AlbumTrashSummary {
  id: string;
  name: string;
  cover_photo_url: string | null;
  photo_count: number;
  deleted_at: string;
  days_until_purge: number;
}

export interface PhotoItem {
  id: string;
  display_url: string;
  thumb_url?: string | null;
  original_url: string;
  caption: string | null;
  order_index: number;
  stardust_score?: number | null;
  rating_count?: number;
  my_rating?: number | null;
  updated_at?: string | null;
  taken_at?: string | null;
  camera_model?: string | null;
}

export interface VoiceMessageItem {
  id: string;
  album_id: string;
  sender_user_id: string;
  sender_nickname?: string | null;
  audio_url: string;
  duration_seconds: number;
  orbit_angle: number;
  is_mine?: boolean;
  listened_at?: string | null;
  created_at: string;
}

export interface DiaryEntry {
  id: string;
  title: string;
  title_en: string | null;
  body: string | null;
  body_en: string | null;
  event_date: string;
  album_id: string | null;
  photo_id: string | null;
  photo_display_url?: string | null;
  image_url: string | null;
  created_at: string;
}

export interface TimeCapsule {
  id: string;
  title: string;
  body: string | null;
  unlock_years: number;
  unlock_at: string;
  status: "sealed" | "ready" | "opened";
  album_id: string | null;
  photo_id: string | null;
  photo_display_url?: string | null;
  image_url: string | null;
  notified_at?: string | null;
  opened_at?: string | null;
  created_at: string;
}

export interface TimeCapsuleSummary {
  total: number;
  sealed: number;
  ready: number;
  opened: number;
}
