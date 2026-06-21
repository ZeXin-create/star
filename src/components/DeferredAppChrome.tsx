"use client";

import { useEffect, useState } from "react";
import GlobalRipple from "@/components/GlobalRipple";
import PersistentGalaxy from "@/components/PersistentGalaxy";
import PageTopLoader from "@/components/PageTopLoader";
import RouteStarTransition from "@/components/RouteStarTransition";
import ScrollParallaxBridge from "@/components/ScrollParallaxBridge";
import SharedAlbumMorph from "@/components/SharedAlbumMorph";
import ScrollToStarButton from "@/components/ScrollToStarButton";
import PwaUpdatePrompt from "@/components/PwaUpdatePrompt";
import InstallPwaHint from "@/components/InstallPwaHint";

function scheduleIdle(cb: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(cb, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(cb, 1);
  return () => window.clearTimeout(id);
}

/** Defers decorative chrome until after first paint to improve FCP / TBT. */
export default function DeferredAppChrome() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    return scheduleIdle(() => setReady(true));
  }, []);

  if (!ready) return null;

  return (
    <>
      <GlobalRipple />
      <PersistentGalaxy />
      <PageTopLoader />
      <RouteStarTransition />
      <ScrollParallaxBridge />
      <SharedAlbumMorph />
      <ScrollToStarButton />
      <PwaUpdatePrompt />
      <InstallPwaHint />
    </>
  );
}
