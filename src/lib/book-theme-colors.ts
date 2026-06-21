import type { ThemeType } from "@/lib/themes";

export interface BookThemeColors {
  shadow: string;
  shadowAccent: string;
  ribbon: string;
  ribbonHighlight: string;
  deskTint: string;
}

export const BOOK_THEME_COLORS: Record<ThemeType, BookThemeColors> = {
  default: {
    shadow: "#4c1d95",
    shadowAccent: "#7c3aed",
    ribbon: "#a78bfa",
    ribbonHighlight: "#c4b5fd",
    deskTint: "#1e1035",
  },
  aurora: {
    shadow: "#064e3b",
    shadowAccent: "#34d399",
    ribbon: "#6ee7b7",
    ribbonHighlight: "#a7f3d0",
    deskTint: "#0a1f1a",
  },
  divine: {
    shadow: "#78350f",
    shadowAccent: "#fbbf24",
    ribbon: "#fcd34d",
    ribbonHighlight: "#fde68a",
    deskTint: "#1f1508",
  },
};

export function getBookThemeColors(theme: string): BookThemeColors {
  if (theme === "aurora" || theme === "divine") {
    return BOOK_THEME_COLORS[theme];
  }
  return BOOK_THEME_COLORS.default;
}
