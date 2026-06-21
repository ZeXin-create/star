"use client";

import { useCallback, useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { formatMessage } from "@/lib/i18n";
import { apiFetch } from "@/lib/api";
import { btnPrimary, btnSecondary, glassCardStatic, inputBase } from "@/lib/ui";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import { stellarToast } from "@/lib/toast";

interface TimeCapsuleQuickSealProps {
  albumId: string;
  albumName: string;
  onSealed?: () => void;
}

export default function TimeCapsuleQuickSeal({
  albumId,
  albumName,
  onSealed,
}: TimeCapsuleQuickSealProps) {
  const t = useT();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [years, setYears] = useState("3");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle(formatMessage(t("quickSeal.defaultTitle"), { name: albumName }));
  }, [albumName, t]);

  const handleSeal = useCallback(async () => {
    if (!title.trim()) return;
    setSaving(true);
    const { error } = await apiFetch("/api/time-capsules", {
      method: "POST",
      body: JSON.stringify({
        title: title.trim(),
        body: body.trim() || null,
        unlock_years: Number(years),
        album_id: albumId,
      }),
    });
    setSaving(false);
    if (error) {
      stellarToast.error(error);
      return;
    }
    stellarToast.info(t("quickSeal.sealed"));
    setBody("");
    onSealed?.();
  }, [albumId, body, onSealed, t, title, years]);

  return (
    <div className={`space-y-3 p-4 ${glassCardStatic}`}>
      <p className="text-sm text-fg-muted">{t("quickSeal.hint")}</p>
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className={`${inputBase} !text-sm`}
        placeholder={t("quickSeal.titlePlaceholder")}
        maxLength={100}
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className={`${inputBase} min-h-[88px] !text-sm`}
        placeholder={t("quickSeal.bodyPlaceholder")}
        maxLength={2000}
      />
      <div className="flex flex-wrap gap-2">
        {["1", "3", "5"].map((y) => (
          <button
            key={y}
            type="button"
            onClick={() => setYears(y)}
            className={`rounded-full px-3 py-1 text-xs ${
              years === y
                ? "bg-violet-500/30 text-accent"
                : "bg-[var(--color-surface)] text-fg-muted hover:text-fg-muted"
            }`}
          >
            {formatMessage(t("quickSeal.yearsLater"), { y })}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={saving || !title.trim()}
        onClick={() => void handleSeal()}
        className={`${btnPrimary} w-full !text-sm`}
      >
        <BtnLoadingLabel loading={saving} loadingText={t("quickSeal.sealing")}>
          {t("quickSeal.sealButton")}
        </BtnLoadingLabel>
      </button>
      <a
        href="/time-capsule"
        className={`${btnSecondary} block w-full text-center !text-xs`}
      >
        {t("quickSeal.viewAll")}
      </a>
    </div>
  );
}
