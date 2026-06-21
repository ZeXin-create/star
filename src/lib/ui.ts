/** Shared Tailwind class strings for consistent UI */
import type { ThemeType } from "@/lib/themes";

const glassEmboss =
  "shadow-[var(--shadow-glass-inset-top),var(--shadow-glass-inset-bottom)]";

const glassBase = `rounded-[var(--radius-lg)] border glass-card-token backdrop-blur-xl ${glassEmboss}`;

export const glassCard = `${glassBase} transition-[transform,box-shadow,border-color] duration-[var(--duration-normal)] ease-[var(--ease-spring)] hover:-translate-y-1.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-glass),var(--shadow-glass-inset-top),var(--shadow-glass-inset-bottom)]`;

export const glassCardStatic = glassBase;

export const iconBtn =
  "inline-flex items-center justify-center rounded-full p-2.5 min-h-11 min-w-11";

export const btnBase = `relative overflow-hidden inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-all duration-[var(--duration-fast)] ease-[var(--ease-out)] active:scale-[0.97] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:active:scale-100 btn-disabled-stripes`;

export const btnPrimary = `${btnBase} btn-glow-breathe btn-primary-token px-6 py-2.5 transition-all duration-[var(--duration-normal)]`;

export const btnLoading =
  "inline-block h-4 w-4 rounded-full border-2 border-[var(--color-border-strong)] border-t-[var(--text-primary)] btn-loading-orbit";

const BTN_GLOW: Record<ThemeType, string> = {
  default: "hover:shadow-[0_0_16px_rgba(167,139,250,0.45)]",
  aurora: "hover:shadow-[0_0_16px_rgba(52,211,153,0.45)]",
  divine: "hover:shadow-[0_0_16px_rgba(251,191,36,0.45)]",
};

/** Primary button with theme-linked glow */
export function btnPrimaryTheme(theme: ThemeType | string = "default") {
  const t = theme === "aurora" || theme === "divine" ? theme : "default";
  return `${btnPrimary} ${BTN_GLOW[t]}`;
}

export const btnSecondary = `${btnBase} border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-sm text-fg-muted hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-hover)] hover:text-fg`;

export const btnGhost = `${btnBase} px-4 py-2 text-sm text-fg-muted hover:bg-[var(--color-surface)] hover:text-fg`;

export const safeBottom = "safe-bottom";

export const inputBase =
  "w-full h-11 rounded-[var(--radius-md)] border input-token px-4 text-base outline-none transition";

export const selectBase = `${inputBase} appearance-none cursor-pointer pr-10 glass-select-field`;

export const pageShell =
  "mx-auto w-full max-w-screen-2xl px-[var(--space-page-x)] py-10 sm:px-[var(--space-page-x-sm)]";

export const dashboardAlbumGrid =
  "dashboard-album-grid grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] [&>*]:mx-auto [&>*]:w-full [&>*]:max-w-sm md:[&>*]:max-w-none xl:[&>*]:max-w-sm";

export const modalBackdrop = "absolute inset-0 bg-black/60 modal-backdrop-enter";

export const modalPanel =
  "relative z-10 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 shadow-2xl backdrop-blur-xl modal-panel-enter";

export const modalMaxWidthMd = "max-w-md";
export const modalMaxWidthLg = "max-w-lg";
