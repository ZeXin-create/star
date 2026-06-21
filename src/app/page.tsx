import type { Metadata } from "next";
import dynamic from "next/dynamic";
import HomeNav from "@/components/HomeNav";
import HomeCta from "@/components/HomeCta";
import HomeHero from "@/components/HomeHero";
import HomeFooter from "@/components/HomeFooter";
import HomeBrandLink from "@/components/HomeBrandLink";
import ScrollBlurHeader from "@/components/ScrollBlurHeader";
import JsonLd from "@/components/JsonLd";
import HomeGalaxyBackgroundLoader from "@/components/HomeGalaxyBackgroundLoader";
import {
  HomeFeaturesSkeleton,
  HomePricingSkeleton,
} from "@/components/HomeSectionSkeletons";

const HomePreview = dynamic(() => import("@/components/HomePreview"));
const HomeFeatures = dynamic(() => import("@/components/HomeFeatures"), {
  loading: () => <HomeFeaturesSkeleton />,
});
const HomePricing = dynamic(() => import("@/components/HomePricing"), {
  loading: () => <HomePricingSkeleton />,
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const SITE_DESCRIPTION = "让每一对恋人的珍贵瞬间，化为宇宙中永不熄灭的星辰";
const OG_DESCRIPTION = "银河情侣相册 — 书本翻页的仪式感，星空下的沉浸感";

export const metadata: Metadata = {
  title: "星忆录 | Stellar Memories",
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: APP_URL,
    languages: {
      "zh-CN": APP_URL,
      en: APP_URL,
      ar: APP_URL,
    },
  },
  openGraph: {
    title: "星忆录 | Stellar Memories",
    description: OG_DESCRIPTION,
    url: APP_URL,
    siteName: "星忆录 Stellar Memories",
    locale: "zh_CN",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "星忆录 Stellar Memories — 银河情侣相册 / Couple albums under the stars",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "星忆录 | Stellar Memories",
    description: OG_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "星忆录 Stellar Memories",
      url: APP_URL,
      description: SITE_DESCRIPTION,
      inLanguage: ["zh-CN", "en", "ar"],
    },
    {
      "@type": "Organization",
      name: "星忆录 Stellar Memories",
      url: APP_URL,
      description: OG_DESCRIPTION,
    },
  ],
};

export default function HomePage() {
  return (
    <div className="relative min-h-screen">
      <JsonLd data={homeJsonLd} />
      <HomeGalaxyBackgroundLoader />

      <ScrollBlurHeader className="flex items-center justify-between px-6 py-6 sm:px-12">
        <HomeBrandLink />
        <HomeNav />
      </ScrollBlurHeader>

      <main className="relative z-10 flex flex-col items-center px-6 pb-24 pt-8 sm:pt-12">
        <HomeHero />

        <HomeCta />

        <HomePreview />

        <HomeFeatures />

        <section className="mx-auto mt-20 w-full max-w-4xl">
          <HomePricing />
        </section>
      </main>

      <HomeFooter />
    </div>
  );
}
