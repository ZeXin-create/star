import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "星忆录 Stellar Memories",
    short_name: "星忆录",
    description: "银河情侣相册 — 以书本翻页的仪式感，书写你们的星缘",
    start_url: "/",
    display: "standalone",
    background_color: "#030014",
    theme_color: "#030014",
    orientation: "portrait-primary",
    lang: "zh-CN",
    categories: ["photo", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
