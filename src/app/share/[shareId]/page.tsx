import type { Metadata } from "next";
import SharePageClient from "./SharePageClient";
import JsonLd from "@/components/JsonLd";
import { fetchShareAlbum, getShareOgImage, getSharePageUrl } from "@/lib/server-api";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shareId: string }>;
}): Promise<Metadata> {
  const { shareId } = await params;
  const data = await fetchShareAlbum(shareId);

  if (!data) {
    return {
      title: "相册不存在 | 星忆录",
      description: "该相册不存在或已设为私密",
    };
  }

  const { album } = data;
  const title = `${album.name} | 星忆录`;
  const description =
    album.star_sentence?.trim() || `在星忆录浏览「${album.name}」— 银河情侣相册`;
  const imageUrl = getShareOgImage(data);
  const pageUrl = getSharePageUrl(shareId);

  return {
    title,
    description,
    openGraph: {
      title: album.name,
      description,
      url: pageUrl,
      siteName: "星忆录 Stellar Memories",
      type: "website",
      locale: "zh_CN",
      images: imageUrl
        ? [
            {
              url: imageUrl,
              width: 1200,
              height: 630,
              alt: album.name,
            },
          ]
        : [],
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: album.name,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;
  const data = await fetchShareAlbum(shareId);
  const pageUrl = getSharePageUrl(shareId);
  const imageUrl = data ? getShareOgImage(data) : null;

  const jsonLd = data
    ? {
        "@context": "https://schema.org",
        "@type": "ImageGallery",
        name: data.album.name,
        description:
          data.album.star_sentence?.trim() ||
          `在星忆录浏览「${data.album.name}」— 银河情侣相册`,
        url: pageUrl,
        ...(imageUrl ? { image: imageUrl } : {}),
        isAccessibleForFree: true,
        publisher: {
          "@type": "Organization",
          name: "星忆录 Stellar Memories",
        },
      }
    : null;

  return (
    <>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <SharePageClient shareId={shareId} />
    </>
  );
}
