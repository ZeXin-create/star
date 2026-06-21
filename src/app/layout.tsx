import "@/lib/three-clock-compat";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Noto_Sans_SC, Noto_Serif_SC } from "next/font/google";
import AuthProvider from "@/components/AuthProvider";
import OfflineOverlay from "@/components/OfflineOverlay";
import OfflineQueueFlusher from "@/components/OfflineQueueFlusher";
import PageFadeIn from "@/components/PageFadeIn";
import SentryInit from "@/components/SentryInit";
import StellarErrorBoundary from "@/components/StellarErrorBoundary";
import BootSplash from "@/components/BootSplash";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import SkipToContent from "@/components/SkipToContent";
import AnalyticsInit from "@/components/AnalyticsInit";
import ToastProvider from "@/components/ToastProvider";
import DeferredAppChrome from "@/components/DeferredAppChrome";
import ReducedMotionBridge from "@/components/ReducedMotionBridge";
import { ThemeModeProvider, type ColorMode } from "@/components/ThemeModeProvider";
import { I18nProvider } from "@/components/I18nProvider";
import { getCookieLocale, type Locale } from "@/lib/i18n";
import "./globals.css";

const notoSans = Noto_Sans_SC({
  variable: "--font-noto-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  preload: false,
});

const notoSerif = Noto_Serif_SC({
  variable: "--font-noto-serif",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  preload: false,
});

export const metadata: Metadata = {
  title: "星忆录 | Stellar Memories",
  description: "让每一对恋人的珍贵瞬间，化为宇宙中永不熄灭的星辰",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "星忆录",
  },
  openGraph: {
    title: "星忆录 | Stellar Memories",
    description: "银河情侣相册 — 书本翻页的仪式感，星空下的沉浸感",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "星忆录 Stellar Memories — 银河情侣相册",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/opengraph-image"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Read locale and color mode from cookies so server and client render the
  // same state. This prevents hydration mismatches caused by providers that
  // default to hardcoded values while the client may have stored preferences.
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const initialLocale: Locale = getCookieLocale(cookieHeader) ?? "zh";
  const initialColorMode: ColorMode = /stellar-color-mode=light/i.test(cookieHeader)
    ? "light"
    : "dark";

  return (
    <html
      lang={initialLocale === "ar" ? "ar" : initialLocale === "en" ? "en" : "zh-CN"}
      data-scroll-behavior="smooth"
      data-theme={initialColorMode}
      className={`${notoSans.variable} ${notoSerif.variable} h-full antialiased`}
    >
      <body className="theme-body min-h-full text-fg">
        <BootSplash />
        <StellarErrorBoundary>
          <ThemeModeProvider initialMode={initialColorMode}>
            <I18nProvider initialLocale={initialLocale}>
              <AuthProvider>
                <ReducedMotionBridge />
                <SentryInit />
                <AnalyticsInit />
                <SkipToContent />
                <ServiceWorkerRegister />
                <ToastProvider />
                <DeferredAppChrome />
                <OfflineOverlay />
                <OfflineQueueFlusher />
                <PageFadeIn>{children}</PageFadeIn>
              </AuthProvider>
            </I18nProvider>
          </ThemeModeProvider>
        </StellarErrorBoundary>
      </body>
    </html>
  );
}
