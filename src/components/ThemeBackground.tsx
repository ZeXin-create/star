"use client";

import GalaxyBackground from "@/components/GalaxyBackground";
import { normalizeTheme } from "@/lib/themes";

interface ThemeBackgroundProps {
  theme?: string;
  className?: string;
}

export default function ThemeBackground({
  theme = "default",
  className = "",
}: ThemeBackgroundProps) {
  const themeType = normalizeTheme(theme);

  return (
    <>
      <GalaxyBackground
        className={className}
        variant={themeType === "default" ? "default" : "dimmed"}
      />
      {themeType === "aurora" && (
        <div
          className="pointer-events-none fixed inset-0 -z-[9] overflow-hidden"
          aria-hidden
        >
          <div className="aurora-band aurora-band-1" />
          <div className="aurora-band aurora-band-2" />
          <div className="aurora-band aurora-band-3" />
        </div>
      )}
      {themeType === "divine" && (
        <div
          className="pointer-events-none fixed inset-0 -z-[9] overflow-hidden"
          aria-hidden
        >
          <div className="divine-rays" />
          <div className="divine-glow" />
        </div>
      )}
    </>
  );
}
