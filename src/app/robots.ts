import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "https://stellarmemories.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/share/", "/auth/login", "/auth/register"],
        disallow: ["/dashboard", "/album/", "/diary", "/time-capsule", "/api/"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
