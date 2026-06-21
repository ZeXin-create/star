"use client";

import { useT } from "@/components/I18nProvider";

export default function ShareBookLoader() {
  const t = useT();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-app">
      <div className="share-book-open relative h-24 w-36">
        <div className="share-book-cover-left absolute bottom-0 left-0 top-0 w-1/2 rounded-l-lg border border-[var(--color-border)] bg-gradient-to-br from-indigo-950 to-purple-950" />
        <div className="share-book-cover-right absolute bottom-0 right-0 top-0 w-1/2 rounded-r-lg border border-[var(--color-border)] bg-gradient-to-br from-purple-950 to-[var(--color-bg-elevated)]" />
        <div className="share-book-page absolute inset-2 rounded bg-[var(--color-surface)] opacity-0" />
      </div>
      <p className="mt-8 text-sm text-fg-subtle">{t("shareLoader.opening")}</p>
    </div>
  );
}
