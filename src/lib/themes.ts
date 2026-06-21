export type ThemeType = "default" | "aurora" | "divine";

export const THEMES: { value: ThemeType; label: string; premium: boolean }[] = [
  { value: "default", label: "默认星空", premium: false },
  { value: "aurora", label: "极光", premium: true },
  { value: "divine", label: "神明光效", premium: true },
];

export const BOOK_STYLES: Record<
  ThemeType,
  { page: string; spine: string; back: string }
> = {
  default: {
    page: "from-indigo-950/90 via-purple-950/80 to-slate-950/90",
    spine: "from-black/30",
    back: "bg-indigo-950/50",
  },
  aurora: {
    page: "from-emerald-950/90 via-teal-900/80 to-indigo-950/90",
    spine: "from-emerald-900/40",
    back: "bg-emerald-950/50",
  },
  divine: {
    page: "from-amber-950/90 via-orange-950/80 to-rose-950/90",
    spine: "from-amber-900/40",
    back: "bg-amber-950/50",
  },
};

export function normalizeTheme(value: string | undefined): ThemeType {
  if (value === "aurora" || value === "divine") return value;
  return "default";
}
