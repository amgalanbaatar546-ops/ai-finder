import { Locale as PrismaLocale } from "@prisma/client";

/**
 * Localisation configuration.
 *
 * Mongolian is the default and the only dictionary currently shipped — the
 * product serves Mongolia, so Mongolian is the product's native language, not
 * a translation of an English original.
 *
 * The `Locale` enum in the Prisma schema (EN | MN) is the source of truth for
 * what a user may choose, and `SUPPORTED_LOCALES` below records what is
 * actually implemented. Keeping those separate is deliberate: a locale can
 * exist as a stored preference before its dictionary is written, and
 * `resolveLocale` degrades to the default rather than rendering `undefined`
 * into the page.
 *
 * Adding English is a mechanical, compiler-enforced task: create
 * `dictionaries/en.ts` typed as `Dictionary` and register it. Every missing
 * key is a build error, so a half-translated locale cannot reach production.
 *
 * There is intentionally no locale segment in the URL. That is a routing
 * decision with real SEO consequences and belongs in the same phase as the
 * rest of the SEO work, not bolted on ahead of it.
 */

export const LOCALES = ["mn", "en"] as const;

export type AppLocale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "mn";

/** Locales with a complete dictionary. */
export const SUPPORTED_LOCALES: readonly AppLocale[] = ["mn"];

/** BCP 47 tags — used for `<html lang>`, `Intl` formatting and OpenGraph. */
export const LOCALE_TAGS: Record<AppLocale, string> = {
  mn: "mn-MN",
  en: "en-US",
};

/** OpenGraph `og:locale` values. */
export const OG_LOCALES: Record<AppLocale, string> = {
  mn: "mn_MN",
  en: "en_US",
};

export const LOCALE_LABELS: Record<AppLocale, string> = {
  mn: "Монгол",
  en: "English",
};

/** Maps the database enum onto an application locale. */
export function fromPrismaLocale(locale: PrismaLocale): AppLocale {
  return locale === PrismaLocale.MN ? "mn" : "en";
}

export function toPrismaLocale(locale: AppLocale): PrismaLocale {
  return locale === "mn" ? PrismaLocale.MN : PrismaLocale.EN;
}

/** Narrows unknown input, falling back to the default rather than throwing. */
export function resolveLocale(value: string | null | undefined): AppLocale {
  if (value && SUPPORTED_LOCALES.includes(value as AppLocale)) {
    return value as AppLocale;
  }
  return DEFAULT_LOCALE;
}
