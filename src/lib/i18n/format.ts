import type { Locale } from "@/lib/i18n";

function localeTag(locale: Locale): string {
  return locale === "en" ? "en-US" : "zh-CN";
}

export function formatDate(
  locale: Locale,
  value: string | Date,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(localeTag(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  }).format(date);
}

export function formatDateTime(
  locale: Locale,
  value: string | Date,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(localeTag(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...options,
  }).format(date);
}

export function formatNumber(
  locale: Locale,
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(localeTag(locale), options).format(value);
}

export function formatCompactNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(localeTag(locale), {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Relative time for comments, wishes, and activity feeds */
export function formatRelativeTime(locale: Locale, value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) {
    return locale === "en" ? "Just now" : locale === "ar" ? "الآن" : "刚刚";
  }
  if (diffMs < 3_600_000) {
    const mins = Math.floor(diffMs / 60_000);
    if (locale === "en") return `${mins}m ago`;
    if (locale === "ar") return `${mins} د`;
    return `${mins} 分钟前`;
  }
  if (diffMs < 86_400_000) {
    const hrs = Math.floor(diffMs / 3_600_000);
    if (locale === "en") return `${hrs}h ago`;
    if (locale === "ar") return `${hrs} س`;
    return `${hrs} 小时前`;
  }

  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  return formatDateTime(
    locale,
    date,
    sameYear
      ? { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
      : undefined,
  );
}
