import { clientEnv } from "@/lib/env.client";

/**
 * Single source of truth for brand copy, navigation and SEO defaults.
 * Imported by both server and client components, so it must never reach for a
 * server-only secret.
 */
export const siteConfig = {
  name: "AI Shopping Finder",
  shortName: "ASF",
  tagline: "Upload a photo. Find the cheapest price worldwide.",
  description:
    "Upload any product photo and our AI identifies it instantly, compares prices across global marketplaces, and delivers it to your door in Mongolia — customs and shipping included in one clear price.",
  url: clientEnv.APP_URL,
  ogImage: "/opengraph-image",
  locale: "en_US",
  supportEmail: "support@example.com",
  keywords: [
    "AI shopping assistant",
    "price comparison Mongolia",
    "global shopping Mongolia",
    "import to Mongolia",
    "photo product search",
    "cheapest price worldwide",
    "Улаанбаатар онлайн худалдан авалт",
  ],
  links: {
    twitter: "https://twitter.com",
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
  },
} as const;

export type SiteConfig = typeof siteConfig;

export const mainNav = [
  { title: "How it works", href: "/#how-it-works" },
  { title: "Marketplaces", href: "/#marketplaces" },
  { title: "Pricing", href: "/#pricing" },
  { title: "FAQ", href: "/#faq" },
] as const;

export const footerNav = [
  {
    title: "Product",
    items: [
      { title: "How it works", href: "/#how-it-works" },
      { title: "Marketplaces", href: "/#marketplaces" },
      { title: "Pricing", href: "/#pricing" },
      { title: "Track an order", href: "/dashboard/orders" },
    ],
  },
  {
    title: "Company",
    items: [
      { title: "About", href: "/about" },
      { title: "Contact", href: "/contact" },
      { title: "Careers", href: "/careers" },
    ],
  },
  {
    title: "Legal",
    items: [
      { title: "Terms of service", href: "/legal/terms" },
      { title: "Privacy policy", href: "/legal/privacy" },
      { title: "Customs & duties", href: "/legal/customs" },
      { title: "Refund policy", href: "/legal/refunds" },
    ],
  },
] as const;
