import { getEffectiveGraphicsTier } from "@/lib/device";

export type NetworkTier = "fast" | "slow" | "offline";

export function getNetworkTier(): NetworkTier {
  if (typeof navigator === "undefined") return "fast";
  if (!navigator.onLine) return "offline";

  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;

  const slow =
    connection?.saveData ||
    connection?.effectiveType === "slow-2g" ||
    connection?.effectiveType === "2g";

  if (slow) return "slow";
  if (connection?.effectiveType === "3g") return "slow";
  return "fast";
}

export function shouldPrefetch(): boolean {
  return getNetworkTier() === "fast" && getEffectiveGraphicsTier() !== "low";
}

/** Lower quality hint for slow connections (CSS / loading strategy). */
export function getImageLoadPriority(): "high" | "low" {
  return getNetworkTier() === "fast" ? "high" : "low";
}
