"use client";

import { useEffect, useState } from "react";
import { apiFetch, type TimeCapsuleSummary } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";

export default function TimeCapsuleNavBadge() {
  const user = useAuthStore((s) => s.user);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    if (!user) {
      setReady(0);
      return;
    }
    apiFetch<TimeCapsuleSummary>("/api/time-capsules/summary").then(({ data }) => {
      setReady(data?.ready ?? 0);
    });
  }, [user]);

  if (ready <= 0) return null;

  return (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-semibold text-[#030014]">
      {ready > 9 ? "9+" : ready}
    </span>
  );
}
