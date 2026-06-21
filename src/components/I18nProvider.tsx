"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getStoredLocale,
  setStoredLocale,
  getLocaleDir,
  getLocaleHtmlLang,
  t,
  type Locale,
  type MessageKey,
} from "@/lib/i18n";

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  tr: (key: MessageKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  children,
  initialLocale,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  // initialLocale from the server cookie ensures SSR and client hydration match.
  // Falls back to "zh" when no cookie is set (first visit or cleared cookies).
  const [locale, setLocaleState] = useState<Locale>(initialLocale ?? "zh");

  // Sync the locale from stored preference only if the server didn't provide one
  // (e.g. first render on a fresh page load with no cookie set).
  useEffect(() => {
    const stored = getStoredLocale();
    if (!initialLocale && stored !== "zh") {
      setLocaleState(stored);
      document.documentElement.lang = getLocaleHtmlLang(stored);
      document.documentElement.dir = getLocaleDir(stored);
      return;
    }
    // Ensure lang/dir are set even when locale comes from the server cookie
    document.documentElement.lang = getLocaleHtmlLang(initialLocale ?? stored);
    document.documentElement.dir = getLocaleDir(initialLocale ?? stored);
  }, [initialLocale]);

  const setLocale = useCallback((next: Locale) => {
    setStoredLocale(next);
    setLocaleState(next);
    document.documentElement.lang = getLocaleHtmlLang(next);
    document.documentElement.dir = getLocaleDir(next);
  }, []);

  const tr = useCallback((key: MessageKey) => t(locale, key), [locale]);

  const value = useMemo(() => ({ locale, setLocale, tr }), [locale, setLocale, tr]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function useT() {
  return useI18n().tr;
}
