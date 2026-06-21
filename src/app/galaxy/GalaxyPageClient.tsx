"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import GalaxyBackground from "@/components/GalaxyBackground";
import { btnGhost, pageShell } from "@/lib/ui";

const GalaxyStarChainCanvas = dynamic(
  () => import("@/components/galaxy/GalaxyStarChainCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[min(78vh,720px)] w-full animate-pulse items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-sm text-fg-subtle">
        星链加载中…
      </div>
    ),
  },
);

export default function GalaxyPageClient() {
  return (
    <div className="relative min-h-screen">
      <GalaxyBackground variant="dimmed" />

      <header
        className={`relative z-10 flex items-center justify-between ${pageShell} pb-2 pt-6`}
      >
        <Link href="/" className={`${btnGhost} !px-0 font-serif text-lg text-fg`}>
          ← 星忆录
        </Link>
        <Link href="/dashboard" className={`${btnGhost} text-fg-muted`}>
          我的相册
        </Link>
      </header>

      <main className={`relative z-10 ${pageShell} pb-16`}>
        <div className="mb-8 text-center">
          <p className="type-body-sm text-accent/80">GALAXY STAR CHAIN</p>
          <h1 className="type-display mt-2 text-fg">银河星链</h1>
          <p className="type-body-sm mx-auto mt-3 max-w-lg text-fg-muted">
            公开相册与恋人关系在银河中化为行星与星链，实时呈现
          </p>
        </div>

        <GalaxyStarChainCanvas />
      </main>
    </div>
  );
}
