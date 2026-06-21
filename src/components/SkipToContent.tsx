"use client";

import { useT } from "@/components/I18nProvider";

export default function SkipToContent() {
  const t = useT();
  return (
    <a href="#main-content" className="skip-to-content">
      {t("common.skipToContent")}
    </a>
  );
}
