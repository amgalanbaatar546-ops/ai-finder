import "server-only";

import { cache } from "react";

import {
  DEFAULT_LOCALE,
  fromPrismaLocale,
  LOCALE_TAGS,
  SUPPORTED_LOCALES,
  type AppLocale,
} from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n";
import { getCurrentUser } from "@/lib/auth/guards";

/**
 * Request-scoped locale resolution.
 *
 * Precedence: the signed-in user's stored preference, then the default. There
 * is deliberately no `Accept-Language` sniffing — a Mongolian customer
 * browsing on a phone shipped with English system settings would be served
 * English despite the product being built for them, and reading a header
 * would also make otherwise-static pages dynamic.
 *
 * `cache` collapses the lookup so a layout, its page and every section
 * resolve the locale once per request rather than once per component.
 */
export const getLocale = cache(async (): Promise<AppLocale> => {
  const user = await getCurrentUser();
  if (!user) return DEFAULT_LOCALE;

  const preferred = fromPrismaLocale(user.locale);
  return SUPPORTED_LOCALES.includes(preferred) ? preferred : DEFAULT_LOCALE;
});

/** The dictionary for the current request. */
export const getRequestDictionary = cache(async (): Promise<Dictionary> => {
  return getDictionary(await getLocale());
});

/** BCP 47 tag for `<html lang>` and `Intl` formatting. */
export const getLocaleTag = cache(async (): Promise<string> => {
  return LOCALE_TAGS[await getLocale()];
});
