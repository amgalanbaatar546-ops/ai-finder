import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { siteConfig } from "@/config/site";
import { OG_LOCALES } from "@/i18n/config";
import { getLocale, getLocaleTag, getRequestDictionary } from "@/i18n/server";
import { jsonLdScript, organizationJsonLd, websiteJsonLd } from "@/lib/seo";

import "./globals.css";

/**
 * Fonts.
 *
 * The `cyrillic` subset is required — the product's copy is Mongolian Cyrillic,
 * and without it every character would fall back to a system font, discarding
 * the entire typographic design. `display: "swap"` renders text immediately in
 * the fallback face and swaps when the webfont arrives; the alternative is
 * invisible text for up to three seconds on a slow connection, which is what
 * Largest Contentful Paint actually measures.
 */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["cyrillic", "latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["cyrillic", "latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [dict, locale] = await Promise.all([getRequestDictionary(), getLocale()]);
  const title = `${dict.meta.name} — ${dict.meta.tagline}`;

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: title,
      template: `%s · ${dict.meta.name}`,
    },
    description: dict.meta.description,
    keywords: [...dict.meta.keywords],
    applicationName: dict.meta.name,
    authors: [{ name: dict.meta.name }],
    creator: dict.meta.name,
    publisher: dict.meta.name,
    formatDetection: { email: false, address: false, telephone: false },
    openGraph: {
      type: "website",
      locale: OG_LOCALES[locale],
      url: siteConfig.url,
      siteName: dict.meta.name,
      title,
      description: dict.meta.description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: dict.meta.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
  };
}

export const viewport: Viewport = {
  // Matches the light/dark page background so mobile browser chrome blends into
  // the page instead of framing it with a mismatched bar.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1120" },
  ],
  width: "device-width",
  initialScale: 1,
  // Zoom is never disabled — pinch-to-zoom is an accessibility requirement,
  // not a design preference.
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [dict, localeTag] = await Promise.all([getRequestDictionary(), getLocaleTag()]);

  return (
    // `lang` must reflect the rendered language: screen readers select their
    // pronunciation rules from it, and getting it wrong makes Mongolian text
    // unintelligible when read aloud.
    //
    // `suppressHydrationWarning` is required because `next-themes` writes the
    // theme class onto <html> before React hydrates — a deliberate mismatch.
    <html lang={localeTag} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          // Static, developer-authored data — never user input, and escaped by
          // `jsonLdScript` regardless.
          dangerouslySetInnerHTML={{
            __html: jsonLdScript([organizationJsonLd(dict), websiteJsonLd(dict)]),
          }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <ThemeProvider>
          {/* Keyboard users must be able to skip the nav on every page. */}
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
          >
            {dict.common.skipToContent}
          </a>

          {children}

          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
