"use client";

import Link from "next/link";
import { Globe, Mail } from "lucide-react";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { getGithubUrl, SUPPORT_EMAIL } from "@/lib/site-links";

const iconClass = "h-5 w-5 text-fg-muted transition-colors duration-200 hover:text-warm";

export default function HomeFooter() {
  const t = useT();
  const githubUrl = getGithubUrl();
  // Server-rendered year is stable (only changes once per year).
  // suppressHydrationWarning handles the rare edge case of rendering
  // across midnight on Dec 31 where server and client could differ.
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-[var(--color-border)] px-6 py-16 sm:px-12">
      <div className="footer-stars pointer-events-none absolute inset-0" />
      <div className="relative z-10 mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          <Link
            href="/privacy"
            className="text-fg-muted transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] rounded"
          >
            {t("footer.privacy")}
          </Link>
          <Link
            href="/terms"
            className="text-fg-muted transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] rounded"
          >
            {t("footer.terms")}
          </Link>
        </div>
        <div className="mb-8 flex items-center justify-center gap-6">
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className={iconClass}
            aria-label={t("footer.emailAria")}
          >
            <Mail strokeWidth={1.5} />
          </a>
          {githubUrl && (
            <a
              href={githubUrl}
              className={iconClass}
              aria-label={t("footer.websiteAria")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Globe strokeWidth={1.5} />
            </a>
          )}
        </div>
        <p className="text-center text-xs text-fg-subtle" suppressHydrationWarning>
          {formatMessage(t("footer.copyright"), { year })}
        </p>
      </div>
    </footer>
  );
}
