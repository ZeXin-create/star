"use client";

import dynamic from "next/dynamic";

const HomeGalaxyBackground = dynamic(() => import("@/components/HomeGalaxyBackground"), {
  ssr: false,
  loading: () => (
    <div
      className="pointer-events-none fixed inset-0 -z-10 bg-[var(--color-bg)]"
      aria-hidden
    />
  ),
});

export default function HomeGalaxyBackgroundLoader() {
  return <HomeGalaxyBackground />;
}
