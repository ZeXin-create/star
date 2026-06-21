"use client";

import { useCallback, useEffect, useState } from "react";
import { btnPrimary, btnGhost } from "@/lib/ui";

const UPDATE_EVENT = "pwa-update-ready";

export function notifyPwaUpdateReady() {
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
}

export default function PwaUpdatePrompt() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onReady = () => setShow(true);
    window.addEventListener(UPDATE_EVENT, onReady);
    return () => window.removeEventListener(UPDATE_EVENT, onReady);
  }, []);

  const refresh = useCallback(() => {
    navigator.serviceWorker.getRegistration().then((reg) => {
      reg?.waiting?.postMessage({ type: "SKIP_WAITING" });
    });
    window.location.reload();
  }, []);

  if (!show) return null;

  return (
    <div
      className="fixed offset-bottom-fab left-1/2 z-toast w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl border border-violet-400/25 bg-[var(--color-bg-elevated)] px-4 py-3 shadow-2xl backdrop-blur-xl"
      role="status"
    >
      <p className="text-sm text-fg">新版本已准备，刷新即可体验</p>
      <p className="mt-0.5 text-xs text-fg-subtle">星轨已更新，等待与你重逢</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setShow(false)}
          className={`${btnGhost} flex-1 !text-xs`}
        >
          稍后
        </button>
        <button
          type="button"
          onClick={refresh}
          className={`${btnPrimary} flex-1 !py-2 !text-xs`}
        >
          刷新
        </button>
      </div>
    </div>
  );
}
