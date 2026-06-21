"use client";

import type { ReactNode } from "react";
import { btnLoading } from "@/lib/ui";

interface BtnLoadingLabelProps {
  loading: boolean;
  children: ReactNode;
  loadingText?: ReactNode;
}

/** Keeps label visible with spinner on the right to avoid width jump. */
export default function BtnLoadingLabel({
  loading,
  children,
  loadingText,
}: BtnLoadingLabelProps) {
  return (
    <>
      <span className="min-w-0 truncate">
        {loading ? (loadingText ?? children) : children}
      </span>
      {loading && <span className={`${btnLoading} ml-2 shrink-0`} aria-hidden />}
    </>
  );
}
