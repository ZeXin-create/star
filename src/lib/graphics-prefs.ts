import type { GraphicsTier } from "@/lib/device";

const GRAPHICS_PREF_KEY = "stellar-graphics-tier";

export function getGraphicsTierOverride(): GraphicsTier | null {
  if (typeof window === "undefined") return null;
  try {
    const v = localStorage.getItem(GRAPHICS_PREF_KEY);
    if (v === "high" || v === "medium" || v === "low") return v;
    return null;
  } catch {
    return null;
  }
}

export function setGraphicsTierOverride(tier: GraphicsTier | "auto") {
  if (tier === "auto") {
    localStorage.removeItem(GRAPHICS_PREF_KEY);
  } else {
    localStorage.setItem(GRAPHICS_PREF_KEY, tier);
  }
  window.dispatchEvent(new CustomEvent("stellar:graphics-tier"));
}
