"use client";

import { useEffect, useState } from "react";
import { btnSecondary } from "@/lib/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPwaHint() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("stellar-pwa-dismiss") === "1") {
        setDismissed(true);
      }
    } catch {
      // ignore
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (dismissed || !deferred) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[90] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-violet-400/30 bg-slate-950/95 px-4 py-3 shadow-xl backdrop-blur-xl sm:left-auto">
      <p className="text-sm text-fg-muted">安装星忆录到桌面，像 App 一样打开</p>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className={`${btnSecondary} !px-3 !py-1.5 !text-xs`}
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem("stellar-pwa-dismiss", "1");
            } catch {
              // ignore
            }
          }}
        >
          稍后
        </button>
        <button
          type="button"
          className={`${btnSecondary} !border-violet-400/40 !px-3 !py-1.5 !text-xs !text-accent`}
          onClick={() => {
            void deferred.prompt().then(() => setDismissed(true));
          }}
        >
          安装
        </button>
      </div>
    </div>
  );
}
