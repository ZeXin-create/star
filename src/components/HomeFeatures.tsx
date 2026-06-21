"use client";

import { BookOpen, Heart, Sparkles, Share2 } from "lucide-react";
import { useT } from "@/components/I18nProvider";

export default function HomeFeatures() {
  const t = useT();

  const features = [
    {
      icon: BookOpen,
      title: t("homeFeatures.bookTitle"),
      desc: t("homeFeatures.bookDesc"),
    },
    {
      icon: Sparkles,
      title: t("homeFeatures.starTitle"),
      desc: t("homeFeatures.starDesc"),
    },
    {
      icon: Heart,
      title: t("homeFeatures.coupleTitle"),
      desc: t("homeFeatures.coupleDesc"),
    },
    {
      icon: Share2,
      title: t("homeFeatures.shareTitle"),
      desc: t("homeFeatures.shareDesc"),
    },
  ];

  return (
    <section
      className="mx-auto mt-16 w-full max-w-4xl"
      aria-labelledby="home-features-title"
    >
      <p className="type-body-sm mx-auto mb-6 max-w-xl text-center text-fg-muted leading-relaxed">
        {t("home.featuresBridge")}
      </p>
      <h2 id="home-features-title" className="type-title mb-8 text-center text-fg">
        {t("home.featuresTitle")}
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        {features.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="group rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition duration-[var(--duration-normal)] ease-[var(--ease-out)] hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-hover)]"
          >
            <div className="flex gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-bg-elevated)] text-accent transition duration-[var(--duration-normal)] group-hover:text-warm">
                <Icon className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <h3 className="type-heading text-fg">{title}</h3>
                <p className="type-body-sm mt-3 text-fg-muted leading-relaxed">{desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
