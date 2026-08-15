import { clientEnv } from "@/lib/env.client";

/**
 * Non-translatable site configuration.
 *
 * Deliberately free of user-facing copy — every string a visitor reads lives in
 * `src/i18n/dictionaries`. What remains here is the brand name (a proper noun,
 * identical in every language), URLs, and structural navigation whose labels
 * are resolved from the dictionary by key.
 */
export const siteConfig = {
  name: "AI Shopping Finder",
  shortName: "ASF",
  url: clientEnv.APP_URL,
  ogImage: "/opengraph-image",
  supportEmail: "support@example.com",
  links: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
  },
} as const;

export type SiteConfig = typeof siteConfig;

/**
 * Main navigation. `labelKey` indexes `dictionary.nav`, so a label is
 * translated once and cannot drift from the link it belongs to.
 */
export const mainNav = [
  { labelKey: "howItWorks", href: "/#how-it-works" },
  { labelKey: "marketplaces", href: "/#marketplaces" },
  { labelKey: "pricing", href: "/#pricing" },
  { labelKey: "faq", href: "/#faq" },
] as const satisfies ReadonlyArray<{ labelKey: string; href: string }>;

/**
 * Footer link structure lives in the footer component itself.
 *
 * It was tried here, but pairing a `groupKey` with a `labelKey` produces a
 * union that TypeScript cannot correlate — `groups[groupKey][labelKey]` is
 * unsound, because "careers" is a valid key of the company group and of no
 * other. Building the list where the dictionary is already in scope keeps every
 * label statically checked, which matters more than centralising four hrefs.
 */
