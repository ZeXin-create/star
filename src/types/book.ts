export interface BookPage {
  id: string;
  imageUrl?: string;
  caption?: string;
  isCover?: boolean;
  isConstellationFlyleaf?: boolean;
  constellation?: import("@/lib/constellation").ConstellationData;
  title?: string;
  /** Clickable CTA — e.g. last demo page → /auth/register */
  actionHref?: string;
}
