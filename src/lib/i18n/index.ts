import zh from "@/messages/zh.json";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { sanitizeUserText } from "@/lib/sanitize";

export type Locale = "zh" | "en" | "ar";

const messages: Record<Locale, typeof zh> = { zh, en, ar };

export const LOCALE_KEY = "stellar-locale";

export const RTL_LOCALES: ReadonlySet<Locale> = new Set(["ar"]);

export function getLocaleDir(locale: Locale): "ltr" | "rtl" {
  return RTL_LOCALES.has(locale) ? "rtl" : "ltr";
}

export function getLocaleHtmlLang(locale: Locale): string {
  if (locale === "en") return "en";
  if (locale === "ar") return "ar";
  return "zh-CN";
}

export function getStoredLocale(): Locale {
  if (typeof window === "undefined") return "zh";
  try {
    const stored = localStorage.getItem(LOCALE_KEY);
    if (stored === "en" || stored === "zh" || stored === "ar") return stored;
  } catch {
    // ignore
  }
  if (typeof navigator !== "undefined") {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith("en")) return "en";
    if (lang.startsWith("ar")) return "ar";
  }
  return "zh";
}

const COOKIE_MAX_AGE = 31536000; // 1 year in seconds

export function setStoredLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // ignore
  }
  // Sync to cookie so the server can read the locale during SSR
  try {
    document.cookie = `${LOCALE_KEY}=${locale}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  } catch {
    // ignore
  }
}

/**
 * Read the locale from a cookie string (for use in Server Components with next/headers).
 * Returns null if no valid locale cookie is found.
 */
export function getCookieLocale(cookieHeader: string | null | undefined): Locale | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${LOCALE_KEY}=([^;]*)`));
  if (!match) return null;
  const val = match[1];
  if (val === "en" || val === "zh" || val === "ar") return val;
  return null;
}

export function getMessages(locale: Locale) {
  return messages[locale] ?? messages.zh;
}

type NestedKeyOf<T, Prefix extends string = ""> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends object
        ? NestedKeyOf<T[K], Prefix extends "" ? K : `${Prefix}.${K}`>
        : Prefix extends ""
          ? K
          : `${Prefix}.${K}`;
    }[keyof T & string]
  : never;

export type MessageKey = NestedKeyOf<typeof zh>;

export function t(locale: Locale, key: MessageKey): string {
  const parts = key.split(".");
  let cur: unknown = getMessages(locale);
  for (const p of parts) {
    if (cur && typeof cur === "object" && p in cur) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return key;
    }
  }
  return typeof cur === "string" ? cur : key;
}

/** Replace `{name}` placeholders in translated strings */
export function formatMessage(
  template: string,
  params: Record<string, string | number>,
): string {
  return Object.entries(params).reduce(
    (acc, [key, val]) => acc.replaceAll(`{${key}}`, String(val)),
    template,
  );
}

/** Bilingual star sentence display */
export function formatBilingualStar(
  locale: Locale,
  zhText: string | null | undefined,
  enText: string | null | undefined,
): string {
  const primary = locale === "en" ? enText || zhText : zhText || enText;
  const secondary = locale === "en" ? zhText : enText;
  const safePrimary = sanitizeUserText(primary);
  if (!safePrimary) return "";
  const safeSecondary = sanitizeUserText(secondary);
  if (safeSecondary && safeSecondary !== safePrimary) {
    return `${safePrimary}\n${safeSecondary}`;
  }
  return safePrimary;
}
