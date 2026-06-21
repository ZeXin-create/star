/** Product analytics — GA4 / PostHog via env (anonymous, opt-in friendly). */

export type FunnelStep =
  | "album_created"
  | "photo_uploaded"
  | "share_link_copied"
  | "payment_modal_opened"
  | "album_deleted";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    posthog?: { capture: (event: string, props?: Record<string, unknown>) => void };
  }
}

export function trackEvent(name: FunnelStep | string, props?: Record<string, unknown>) {
  if (typeof window === "undefined") return;

  try {
    window.gtag?.("event", name, props);
  } catch {
    // ignore
  }

  try {
    window.posthog?.capture(name, props);
  } catch {
    // ignore
  }
}

export function trackPageView(path: string) {
  if (typeof window === "undefined") return;
  try {
    window.gtag?.("event", "page_view", { page_path: path });
  } catch {
    // ignore
  }
}
