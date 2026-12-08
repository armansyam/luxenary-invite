import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";

export const viewport: Viewport = {
  themeColor: "#faf8f5",
  colorScheme: "only light" as any,
};
import { Geist, Geist_Mono, Cormorant_Garamond, DM_Sans } from "next/font/google";
import { Providers } from "@/lib/session";
import { AnalyticsPixels } from "@/components/AnalyticsPixels";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

import { getPublicPlatformSettings } from "@/lib/settings";
import { getDynamicServerAppUrl } from "@/lib/serverDomainUtils";
import { jsonForInlineScript } from "@/lib/safeJson";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const [settings, siteUrl, reqHeaders] = await Promise.all([
    getPublicPlatformSettings(),
    getDynamicServerAppUrl(),
    headers(),
  ]);
  // Canonical per halaman tanpa query (/demo?style=modern -> /demo). Path dikirim proxy.ts hanya untuk domain utama,
  // karena halaman klien seperti /demo dirender di klien dan tidak bisa mengekspor metadata sendiri.
  const canonicalPath = reqHeaders.get("x-lux-pathname");
  const brandName = settings.platformName || "Sistem Undangan";
  const tagline = settings.heroTagline || "Undangan Digital Elegan, Hangat & Berkelas";
  const desc = settings.heroSubtitle || "Platform undangan digital self-service dengan desain estetika mewah dan eksklusif.";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${brandName} — ${tagline}`,
      template: `%s | ${brandName}`,
    },
    description: tagline,
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: siteUrl,
      siteName: brandName,
      title: `${brandName} — ${tagline}`,
      description: desc,
      images: [
        {
          url: "/assets/brand/og-banner.jpg",
          width: 1200,
          height: 630,
          alt: `${brandName} Preview`,
          type: "image/jpeg",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${brandName} — ${tagline}`,
      description: desc,
      images: ["/assets/brand/og-banner.jpg"],
    },
    keywords: [
      brandName,
      "Undangan Digital",
      "Digital Invitation",
      "Undangan Website",
      "Undangan Online",
    ],
    alternates: canonicalPath?.startsWith("/") ? { canonical: `${siteUrl}${canonicalPath}` } : undefined,
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
        { url: "/brand/favicon-48x48.png", sizes: "48x48", type: "image/png" },
        { url: "/brand/favicon-96x96.png", sizes: "96x96", type: "image/png" },
        { url: "/brand/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      ],
      shortcut: "/favicon.ico",
      apple: [
        { url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      ],
    },
  };
}
const LUXENARY_WATERMARK_COMMENT = `
<!--
  ==============================================================
  STOP! PERHATIAN!
  --------------------------------------------------------------
  Sistem dan desain antarmuka ini dilindungi oleh hak cipta.
  Dilarang keras menyalin, menduplikasi, atau menjual ulang 
  tanpa izin lisensi resmi pengembang.
  
  Hak cipta dilindungi undang-undang.
  ==============================================================
-->
`;

const LUXENARY_WATERMARK_SCRIPT = `(function(){try{if(window.console&&console.log){console.log("%cSTOP!","color: #ef4444; font-size: 50px; font-weight: 900; text-shadow: 2px 2px 0 #000; font-family: sans-serif;");console.log("%cIni adalah properti sistem berlisensi resmi.","color: #b5833c; font-size: 20px; font-weight: bold;");console.log("%cSegala bentuk pencurian kode, scraping, atau modifikasi ilegal dilarang keras.\\nDomain saat ini: "+window.location.hostname,"font-size: 14px; color: #a8a29e;");}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, siteUrl, reqHeaders] = await Promise.all([
    getPublicPlatformSettings(),
    getDynamicServerAppUrl(),
    headers(),
  ]);
  const nonce = reqHeaders.get("x-nonce") || undefined;
  const brandName = settings.platformName || "Sistem Undangan";
  const tagline = settings.heroTagline || "Undangan Digital Elegan, Hangat & Berkelas";

  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} ${cormorantGaramond.variable} ${dmSans.variable} h-full antialiased`}
      style={{ colorScheme: "only light" as any }}
    >
      <head>
        <meta name="color-scheme" content="only light" />
        <meta name="supported-color-schemes" content="only light" />
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: jsonForInlineScript({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": brandName,
              "alternateName": [brandName],
              "url": siteUrl,
              "description": tagline,
            }),
          }}
        />
      </head>
      <body
        className="min-h-full flex flex-col bg-[#faf8f5] text-[#2d2c2a]"
        style={{ colorScheme: "only light" as any, backgroundColor: "#faf8f5", color: "#2d2c2a" }}
      >
        <div dangerouslySetInnerHTML={{ __html: LUXENARY_WATERMARK_COMMENT }} />
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: LUXENARY_WATERMARK_SCRIPT }}
        />
        <AnalyticsPixels
          metaPixelId={settings.metaPixelId}
          tiktokPixelId={settings.tiktokPixelId}
          ga4MeasurementId={settings.ga4MeasurementId}
          nonce={nonce}
        />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
