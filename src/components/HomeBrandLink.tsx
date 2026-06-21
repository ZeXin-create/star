"use client";

import Link from "next/link";
import { useT } from "@/components/I18nProvider";

export default function HomeBrandLink() {
  const t = useT();
  return (
    <Link
      href="/"
      className="font-serif text-xl tracking-widest text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] rounded"
    >
      {t("common.appName")}
    </Link>
  );
}
