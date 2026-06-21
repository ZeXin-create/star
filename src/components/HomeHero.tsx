"use client";

import { useT } from "@/components/I18nProvider";

export default function HomeHero() {
  const t = useT();

  return (
    <div className="mb-12 text-center">
      <p className="mb-5 text-sm tracking-[0.35em] text-accent sm:text-base">
        {t("common.appSubtitle")}
      </p>
      <h1 className="mx-auto max-w-[52rem] font-serif leading-[1.08] text-fg">
        <span className="block text-3xl font-medium tracking-wide sm:text-4xl md:text-5xl">
          {t("home.tagline")}
        </span>
        <span className="mt-3 block bg-gradient-to-r from-[var(--color-accent)] via-[var(--color-accent-pink)] to-[var(--color-warning)] bg-clip-text text-4xl font-bold text-transparent sm:text-5xl md:text-6xl lg:text-7xl">
          {t("home.headline")}
        </span>
      </h1>
      <p className="type-body mx-auto mt-8 max-w-xl leading-relaxed text-fg-muted sm:mt-10 sm:text-lg">
        {t("home.description")}
      </p>
    </div>
  );
}
