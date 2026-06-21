"use client";

import { useI18n } from "@/components/I18nProvider";
import { formatDateTime } from "@/lib/i18n/format";

export default function OfflineReadBanner({ cachedAt }: { cachedAt: number }) {
  const { locale, tr } = useI18n();
  const when = formatDateTime(locale, new Date(cachedAt));

  return (
    <div
      role="status"
      className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-100/90"
    >
      {tr("offline.bannerCacheHint")} · {when}
    </div>
  );
}
