"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useT } from "@/components/I18nProvider";

export type ColorMode = "dark" | "light";

const STORAGE_KEY = "stellar-color-mode";
const COOKIE_MAX_AGE = 31536000; // 1 year

/** Parse the color mode from a cookie header string (for Server Components). */
export function getCookieColorMode(cookieHeader: string | null | undefined): ColorMode {
  if (!cookieHeader) return "dark";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${STORAGE_KEY}=([^;]*)`));
  if (match && (match[1] === "dark" || match[1] === "light")) {
    return match[1];
  }
  return "dark";
}

const ThemeModeContext = createContext<{
  mode: ColorMode;
  toggle: () => void;
}>({ mode: "dark", toggle: () => {} });

export function useThemeMode() {
  return useContext(ThemeModeContext);
}

function applyMode(mode: ColorMode) {
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
}

function persistMode(mode: ColorMode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignore
  }
  try {
    document.cookie = `${STORAGE_KEY}=${mode}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  } catch {
    // ignore
  }
}

export function ThemeModeProvider({
  children,
  initialMode = "dark",
}: {
  children: React.ReactNode;
  initialMode?: ColorMode;
}) {
  const [mode, setMode] = useState<ColorMode>(initialMode);

  useEffect(() => {
    // Sync lang/dir (already handled by I18nProvider, but ensure theme is applied)
    applyMode(initialMode);
  }, [initialMode]);

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next: ColorMode = prev === "dark" ? "light" : "dark";
      persistMode(next);
      applyMode(next);
      return next;
    });
  }, []);

  return (
    <ThemeModeContext.Provider value={{ mode, toggle }}>
      {children}
    </ThemeModeContext.Provider>
  );
}

export function ThemeModeToggle({
  className = "",
  disabled = false,
}: {
  className?: string;
  disabled?: boolean;
}) {
  const { mode, toggle } = useThemeMode();
  const t = useT();

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs text-fg-muted transition hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-hover)] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] disabled:pointer-events-none disabled:opacity-50 ${className}`}
      aria-label={
        mode === "dark" ? t("themeMode.switchToLight") : t("themeMode.switchToDark")
      }
    >
      {mode === "dark" ? (
        <Sun className="icon-hover-play icon-hover-gold h-3.5 w-3.5" strokeWidth={1.5} />
      ) : (
        <Moon className="icon-hover-play icon-hover-gold h-3.5 w-3.5" strokeWidth={1.5} />
      )}
      {mode === "dark" ? t("themeMode.light") : t("themeMode.dark")}
    </button>
  );
}
