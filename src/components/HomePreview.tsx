"use client";

import Link from "next/link";
import { useT } from "@/components/I18nProvider";
import { glassCardStatic } from "@/lib/ui";

const PHOTO_TILES = [
  "from-[color-mix(in_srgb,var(--color-accent)_35%,var(--color-bg-elevated))]",
  "from-[color-mix(in_srgb,var(--color-accent-pink)_30%,var(--color-bg-elevated))]",
  "from-[color-mix(in_srgb,var(--color-warning)_25%,var(--color-bg-elevated))]",
  "from-[color-mix(in_srgb,var(--color-primary)_30%,var(--color-bg-elevated))]",
] as const;

const cardClass =
  "rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)]/95 shadow-sm transition duration-[var(--duration-normal)] ease-[var(--ease-out)]";

export default function HomePreview() {
  const t = useT();

  return (
    <section
      className="mx-auto mt-20 w-full max-w-5xl"
      aria-labelledby="home-preview-title"
    >
      <h2 id="home-preview-title" className="type-title text-center text-fg">
        {t("homePreview.title")}
      </h2>
      <p className="type-body-sm mx-auto mt-3 max-w-lg text-center text-fg-muted leading-relaxed">
        {t("homePreview.subtitle")}
      </p>

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        <article
          className={`home-preview-card ${cardClass} flex flex-col overflow-hidden`}
        >
          <div
            className="flex h-44 items-center justify-center rounded-t-[var(--radius-xl)] bg-[var(--color-bg-elevated)]/75 p-6"
            aria-hidden
          >
            <div className="relative h-32 w-44 [perspective:900px]">
              <div className="relative h-full w-full [transform-style:preserve-3d]">
                <div className="absolute inset-y-2 left-2 right-[48%] rounded-l-xl border border-[var(--color-border)] bg-gradient-to-br from-[var(--color-bg-elevated)] to-[var(--color-surface)]" />
                <div className="home-preview-book-leaf absolute inset-y-1 right-1 left-[46%] origin-left rounded-r-xl border border-[var(--color-border-strong)] bg-gradient-to-bl from-[var(--color-surface-hover)] to-[var(--color-bg-elevated)] [transform:rotateY(-22deg)]">
                  <div className="flex h-full flex-col items-center justify-center gap-1 px-2 text-center">
                    <span className="text-lg text-warm">✦</span>
                    <span className="line-clamp-2 font-serif text-[10px] leading-tight text-accent">
                      {t("homePreview.bookCaption")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="px-6 pb-6 pt-5 text-center">
            <p className="type-heading text-fg">{t("homePreview.bookTitle")}</p>
          </div>
        </article>

        <article
          className={`home-preview-card ${cardClass} flex flex-col overflow-hidden`}
        >
          <div
            className="flex h-44 items-center justify-center rounded-t-[var(--radius-xl)] bg-[var(--color-bg-elevated)]/75 p-6"
            aria-hidden
          >
            <div className="home-preview-album-mock w-full max-w-[220px] rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-sm">
              <p className="mb-3 truncate text-center font-serif text-[10px] text-accent">
                {t("homePreview.albumCaption")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PHOTO_TILES.map((tone, i) => (
                  <div
                    key={tone}
                    className={`aspect-square rounded-2xl bg-gradient-to-br ${tone} to-[var(--color-bg)]`}
                    style={{ opacity: 1 - i * 0.08 }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="px-6 pb-6 pt-5 text-center">
            <p className="type-heading text-fg">{t("homePreview.albumTitle")}</p>
          </div>
        </article>

        <article
          className={`home-preview-card ${cardClass} flex flex-col overflow-hidden`}
        >
          <div
            className="relative flex h-44 items-center justify-center overflow-hidden rounded-t-[var(--radius-xl)] bg-[var(--color-bg-elevated)]/75"
            aria-hidden
          >
            <div className="absolute inset-0 opacity-25">
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className="absolute h-1 w-1 rounded-full bg-accent"
                  style={{
                    left: `${10 + ((i * 41) % 78)}%`,
                    top: `${8 + ((i * 27) % 84)}%`,
                  }}
                />
              ))}
            </div>
            <div className="home-preview-galaxy-core relative flex h-20 w-20 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_35%,var(--color-accent),var(--color-primary)_55%,transparent_72%)] shadow-[0_0_32px_var(--color-accent-glow)]">
              <span className="text-2xl text-fg">✦</span>
            </div>
          </div>
          <div className="px-6 pb-6 pt-5 text-center">
            <p className="type-heading text-fg">{t("homePreview.galaxyTitle")}</p>
            <Link
              href="/galaxy"
              className="type-link mt-3 inline-block text-sm text-accent hover:text-warm"
            >
              {t("homePreview.galaxyLink")}
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
