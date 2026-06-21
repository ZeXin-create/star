"use client";

import { useI18n } from "@/components/I18nProvider";
import { btnGhost } from "@/lib/ui";
import type { Locale } from "@/lib/i18n";

const LOCALE_CYCLE: Locale[] = ["zh", "en", "ar"];
const LOCALE_LABEL: Record<Locale, string> = {
  zh: "中文",
  en: "EN",
  ar: "ع",
};

export default function LocaleSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale } = useI18n();

  const toggle = () => {
    const idx = LOCALE_CYCLE.indexOf(locale);
    const next = LOCALE_CYCLE[(idx + 1) % LOCALE_CYCLE.length];
    setLocale(next);
  };

  const nextIdx = (LOCALE_CYCLE.indexOf(locale) + 1) % LOCALE_CYCLE.length;
  const nextLocale = LOCALE_CYCLE[nextIdx];

  return (
    <button
      type="button"
      onClick={toggle}
      className={`${btnGhost} !px-2 !py-1 !text-xs tracking-wide ${className}`}
      aria-label={`Switch language to ${LOCALE_LABEL[nextLocale]}`}
    >
      {LOCALE_LABEL[nextLocale]}
    </button>
  );
}

export function LocaleSelect({ className = "" }: { className?: string }) {
  const { locale, setLocale } = useI18n();

  return (
    <select
      value={locale}
      onChange={(e) => setLocale(e.target.value as Locale)}
      className={`rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs text-fg-muted outline-none ${className}`}
      aria-label="Language"
    >
      <option value="zh" className="bg-[var(--color-bg-elevated)]">
        中文
      </option>
      <option value="en" className="bg-[var(--color-bg-elevated)]">
        English
      </option>
      <option value="ar" className="bg-[var(--color-bg-elevated)]">
        العربية
      </option>
    </select>
  );
}
