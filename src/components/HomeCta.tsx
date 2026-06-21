"use client";

import Link from "next/link";
import { useAuthStore } from "@/store/useAuthStore";
import GlowCtaButton from "@/components/GlowCtaButton";
import { useT } from "@/components/I18nProvider";
import { btnGhost } from "@/lib/ui";
import { getDemoSharePath } from "@/lib/site-links";

export default function HomeCta() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const t = useT();
  const demoSharePath = getDemoSharePath();

  if (isLoading) {
    return (
      <div
        className="pointer-events-auto relative mt-12 h-14 w-48 min-w-[11rem] overflow-hidden rounded-full bg-[var(--color-surface)] sm:w-56"
        aria-busy="true"
      >
        <div className="shimmer absolute inset-0" />
      </div>
    );
  }

  return (
    <div className="pointer-events-auto flex flex-col items-center">
      {user ? (
        <GlowCtaButton href="/dashboard">{t("home.ctaUser")}</GlowCtaButton>
      ) : (
        <GlowCtaButton href="/auth/register">{t("home.ctaGuest")}</GlowCtaButton>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Link href="/galaxy" className={`${btnGhost} !text-sm text-accent`}>
          {t("home.ctaTryGalaxy")}
        </Link>
        {demoSharePath && (
          <>
            <span className="text-fg-subtle" aria-hidden>
              ·
            </span>
            <Link href={demoSharePath} className={`${btnGhost} !text-sm`}>
              {t("home.ctaViewShare")}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
