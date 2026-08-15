import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { DEFAULT_LOCALE, OG_LOCALES } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * SEO helpers.
 *
 * `metadataBase` is set once in the root layout, which is what lets every other
 * route declare relative image paths and still emit absolute OpenGraph URLs —
 * a relative `og:image` is silently ignored by every crawler.
 */

export interface PageMetadataInput {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  /** Set on pages that must never appear in search results (dashboard, admin). */
  noIndex?: boolean;
}

export function buildMetadata({
  title,
  description,
  path = "/",
  image = siteConfig.ogImage,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const url = `${siteConfig.url}${path}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: OG_LOCALES[DEFAULT_LOCALE],
      url,
      title,
      description,
      siteName: siteConfig.name,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: noIndex
      ? { index: false, follow: false, nocache: true }
      : {
          index: true,
          follow: true,
          googleBot: { index: true, follow: true, "max-image-preview": "large" },
        },
  };
}

/**
 * Structured data.
 *
 * Rendered as a `<script type="application/ld+json">` tag. The FAQ entries are
 * generated from the same dictionary the page renders, so a rich result can
 * never advertise an answer the page does not contain — which is both a Google
 * policy violation and a trust problem.
 */
export function organizationJsonLd(dict: Dictionary) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    description: dict.meta.description,
    areaServed: { "@type": "Country", name: "Mongolia" },
    contactPoint: {
      "@type": "ContactPoint",
      email: siteConfig.supportEmail,
      contactType: "customer support",
      availableLanguage: ["mn", "en"],
    },
  };
}

export function websiteJsonLd(dict: Dictionary) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: dict.meta.description,
    inLanguage: "mn",
  };
}

export function faqJsonLd(dict: Dictionary) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "mn",
    mainEntity: Object.values(dict.faq.items).map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

/**
 * Serialises JSON-LD for injection.
 *
 * `<` is escaped because a `</script>` sequence inside a JSON string would
 * otherwise terminate the script tag early — a genuine XSS vector the moment
 * any of this data becomes user-influenced.
 */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
