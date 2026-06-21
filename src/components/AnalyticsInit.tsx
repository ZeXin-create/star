"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackPageView } from "@/lib/analytics";

declare global {
  interface Window {
    posthog?: { capture: (event: string, props?: Record<string, unknown>) => void };
  }
}

export default function AnalyticsInit() {
  const pathname = usePathname();
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://app.posthog.com";

  useEffect(() => {
    if (gaId && !document.getElementById("ga-script")) {
      const s = document.createElement("script");
      s.id = "ga-script";
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
      document.head.appendChild(s);
      window.gtag = function gtag(...args: unknown[]) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).dataLayer = (window as any).dataLayer || [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).dataLayer.push(args);
      };
      window.gtag("js", new Date());
      window.gtag("config", gaId, { anonymize_ip: true });
    }

    if (posthogKey && !document.getElementById("posthog-script")) {
      const s = document.createElement("script");
      s.id = "posthog-script";
      s.async = true;
      s.src = `${posthogHost.replace(/\/$/, "")}/static/array.js`;
      s.onload = () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ph = (window as any).posthog;
        if (ph?.init) {
          ph.init(posthogKey, {
            api_host: posthogHost,
            capture_pageview: false,
            persistence: "localStorage",
          });
          window.posthog = ph;
        }
      };
      document.head.appendChild(s);
    }
  }, [gaId, posthogHost, posthogKey]);

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  return null;
}
