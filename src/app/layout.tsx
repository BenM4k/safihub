import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { RootProviders } from "@/components/layout/root-providers";
import { RootShellFallback } from "@/components/layout/root-shell-fallback";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { BOOTSTRAP_THEME_SCRIPT } from "@/lib/bootstrap-theme-script";
import { getAppBaseUrl } from "@/lib/app-url";
import { createOrganizationJsonLd, createWebSiteJsonLd } from "@/lib/json-ld";
import "./globals.css";

// One variable font for display + body keeps the payload small on 3G.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const baseUrl = getAppBaseUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2824D5",
};

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "SafiHub — Pressing & Blanchisserie à la demande à Bukavu",
    template: "%s | SafiHub",
  },
  description:
    "Le pressing moderne à Bukavu avec collecte et livraison à domicile en 24h-48h. Double comptage au seuil, photos d'état et paiement Cash on Delivery en CDF et USD.",
  applicationName: "SafiHub",
  authors: [{ name: "SafiHub Team" }],
  creator: "SafiHub",
  publisher: "SafiHub",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "fr-CD": "/",
      "sw-CD": "/",
      "en-US": "/",
    },
  },
  openGraph: {
    type: "website",
    locale: "fr_CD",
    alternateLocale: ["sw_CD", "en_US"],
    url: baseUrl,
    siteName: "SafiHub",
    title: "SafiHub — Pressing & Blanchisserie à la demande à Bukavu",
    description:
      "Le pressing moderne à Bukavu avec collecte et livraison à domicile en 24h-48h. Double comptage au seuil, photos d'état et paiement Cash on Delivery.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "SafiHub — Pressing & Blanchisserie à Bukavu",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SafiHub — Pressing & Blanchisserie à la demande à Bukavu",
    description:
      "Le pressing moderne à Bukavu avec collecte et livraison à domicile en 24h-48h.",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [
      {
        url: "/favicon-light.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/favicon-dark.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/favicon.ico",
        sizes: "any",
      },
    ],
    apple: [
      {
        url: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang={DEFAULT_LOCALE}
      className={`${jakarta.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(createOrganizationJsonLd()),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(createWebSiteJsonLd()),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: BOOTSTRAP_THEME_SCRIPT,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col pb-16 md:pb-0">
        <Suspense fallback={<RootShellFallback />}>
          <RootProviders>{children}</RootProviders>
        </Suspense>
      </body>
    </html>
  );
}
