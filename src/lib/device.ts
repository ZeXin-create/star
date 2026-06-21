import { getGraphicsTierOverride } from "@/lib/graphics-prefs";

export type GraphicsTier = "high" | "medium" | "low";

export interface GraphicsSettings {
  tier: GraphicsTier;
  starCount: number;
  pixelRatioCap: number;
  nebulaSegments: number;
  enableMouseParallax: boolean;
}

const TIER_SETTINGS: Record<GraphicsTier, Omit<GraphicsSettings, "tier">> = {
  high: {
    starCount: 4000,
    pixelRatioCap: 2,
    nebulaSegments: 32,
    enableMouseParallax: true,
  },
  medium: {
    starCount: 2000,
    pixelRatioCap: 1.5,
    nebulaSegments: 24,
    enableMouseParallax: true,
  },
  low: {
    starCount: 800,
    pixelRatioCap: 1,
    nebulaSegments: 16,
    enableMouseParallax: false,
  },
};

function isMobileUserAgent(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function isMobileDevice(): boolean {
  return isMobileUserAgent();
}

export function detectGraphicsTier(): GraphicsTier {
  if (typeof navigator === "undefined") return "high";

  const cores = navigator.hardwareConcurrency ?? 4;
  const isMobile = isMobileUserAgent();

  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  const saveData = connection?.saveData ?? false;
  const slowNetwork =
    connection?.effectiveType === "slow-2g" ||
    connection?.effectiveType === "2g" ||
    connection?.effectiveType === "3g";

  if (saveData || slowNetwork) return "low";
  if (isMobile && cores <= 4) return "low";
  if (isMobile || cores <= 4) return "medium";
  return "high";
}

export function getEffectiveGraphicsTier(): GraphicsTier {
  return getGraphicsTierOverride() ?? detectGraphicsTier();
}

export function getGraphicsSettings(): GraphicsSettings {
  const tier = getEffectiveGraphicsTier();
  return { tier, ...TIER_SETTINGS[tier] };
}
