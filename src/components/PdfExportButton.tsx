"use client";

import { useState } from "react";
import type { BookPage } from "@/components/Book3D";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import { useT } from "@/components/I18nProvider";
import { btnSecondary } from "@/lib/ui";

interface PdfExportButtonProps {
  pages: BookPage[];
  albumName: string;
  isPaid: boolean;
  onUpgrade?: () => void;
  className?: string;
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function fitImage(
  img: HTMLImageElement,
  maxW: number,
  maxH: number,
): { w: number; h: number; x: number; y: number } {
  const ratio = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * ratio;
  const h = img.height * ratio;
  return { w, h, x: (maxW - w) / 2, y: (maxH - h) / 2 };
}

export default function PdfExportButton({
  pages,
  albumName,
  isPaid,
  onUpgrade,
  className = "",
}: PdfExportButtonProps) {
  const t = useT();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    if (!isPaid) {
      onUpgrade?.();
      return;
    }

    setExporting(true);
    setError(null);

    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 15;
      const contentW = pageW - margin * 2;
      const contentH = pageH - margin * 2 - 10;

      for (let i = 0; i < pages.length; i++) {
        if (i > 0) doc.addPage();

        const page = pages[i];

        doc.setFontSize(9);
        doc.setTextColor(150);
        doc.text(`${i + 1} / ${pages.length}`, pageW / 2, pageH - 8, {
          align: "center",
        });

        if (page.isCover) {
          doc.setFontSize(28);
          doc.setTextColor(80, 60, 120);
          doc.text(page.title ?? albumName, pageW / 2, pageH / 2 - 10, {
            align: "center",
          });
          if (page.caption) {
            doc.setFontSize(12);
            doc.setTextColor(120);
            const lines = doc.splitTextToSize(page.caption, contentW);
            doc.text(lines, pageW / 2, pageH / 2 + 10, { align: "center" });
          }
          if (page.imageUrl) {
            try {
              const img = await loadImage(page.imageUrl);
              const { w, h, x, y } = fitImage(img, contentW, contentH * 0.5);
              doc.addImage(img, "JPEG", margin + x, margin + y, w, h);
            } catch {
              // Cover image optional
            }
          }
        } else if (page.imageUrl) {
          try {
            const img = await loadImage(page.imageUrl);
            const captionSpace = page.caption ? 20 : 0;
            const { w, h, x, y } = fitImage(img, contentW, contentH - captionSpace);
            doc.addImage(img, "JPEG", margin + x, margin + y, w, h);

            if (page.caption) {
              doc.setFontSize(11);
              doc.setTextColor(80);
              const lines = doc.splitTextToSize(page.caption, contentW);
              doc.text(lines, pageW / 2, pageH - margin - 5, { align: "center" });
            }
          } catch {
            doc.setFontSize(14);
            doc.setTextColor(150);
            doc.text(t("pdf.imageFailed"), pageW / 2, pageH / 2, { align: "center" });
          }
        }
      }

      doc.save(`${albumName}-${t("pdf.filenameSuffix")}.pdf`);
    } catch {
      setError(t("pdf.exportFailed"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleExport}
        disabled={exporting || pages.length === 0}
        className={`${btnSecondary} disabled:opacity-40`}
      >
        <BtnLoadingLabel loading={exporting} loadingText={t("pdf.exporting")}>
          {isPaid ? t("pdf.export") : t("pdf.exportPremium")}
        </BtnLoadingLabel>
      </button>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
