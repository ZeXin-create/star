"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import CopySparkles from "@/components/CopySparkles";
import { useI18n } from "@/components/I18nProvider";
import { buildShareCopyText } from "@/lib/share-copy";
import { trackEvent } from "@/lib/analytics";
import { stellarToast } from "@/lib/toast";

interface CopyLinkButtonProps {
  url: string;
  albumName?: string;
  shareId?: string;
  pageIndex?: number;
  className?: string;
  label?: string;
  copiedLabel?: string;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement("input");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    document.body.removeChild(input);
  }
}

export default function CopyLinkButton({
  url,
  albumName,
  shareId,
  pageIndex,
  className = "",
  label = "复制链接",
  copiedLabel = "已复制 ✨",
}: CopyLinkButtonProps) {
  const { locale } = useI18n();
  const [copied, setCopied] = useState(false);
  const [sparkleTrigger, setSparkleTrigger] = useState(0);

  const handleCopy = async () => {
    const text =
      albumName && shareId
        ? buildShareCopyText(shareId, albumName, locale, pageIndex)
        : url;

    await copyText(text);
    setCopied(true);
    trackEvent("share_link_copied", { shareId, pageIndex });
    stellarToast.linkCopied();
    setSparkleTrigger((n) => n + 1);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <>
      <CopySparkles trigger={sparkleTrigger} />
      <button type="button" onClick={handleCopy} className={className}>
        <Bookmark
          className={`icon-hover-play icon-hover-gold mr-1 inline h-3.5 w-3.5 ${copied ? "copy-link-icon-bounce" : ""}`}
          strokeWidth={2}
          fill={copied ? "currentColor" : "none"}
        />
        {copied ? copiedLabel : label}
      </button>
    </>
  );
}
