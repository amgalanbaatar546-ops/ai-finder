import { DEFAULT_LOCALE, type AppLocale } from "@/i18n/config";
import { mn, type Dictionary } from "@/i18n/dictionaries/mn";

/**
 * Dictionary access.
 *
 * Safe to import from both Server and Client Components: dictionaries are
 * plain objects with no server dependencies. Request-scoped locale resolution
 * — which reads the session — lives in `./server.ts` instead, so importing
 * this module from the browser never pulls Prisma into the client bundle.
 *
 * Only Mongolian ships today. `getDictionary` therefore falls back to it for
 * any other locale rather than returning `undefined` and rendering an empty
 * page: a missing translation should degrade to readable text, never to a
 * blank screen.
 */

const DICTIONARIES: Partial<Record<AppLocale, Dictionary>> = {
  mn,
};

export function getDictionary(locale: AppLocale = DEFAULT_LOCALE): Dictionary {
  return DICTIONARIES[locale] ?? mn;
}

/**
 * Fills `{placeholder}` tokens.
 *
 * Sentences are stored whole and interpolated, never concatenated from
 * fragments: Mongolian places its verb last and attaches case endings to
 * nouns, so an English-shaped `"We sent a link to " + email` cannot be
 * translated correctly by any translator.
 *
 * An unmatched placeholder is left verbatim, which makes the mistake obvious
 * in review instead of silently printing "undefined" to a customer.
 */
export function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export type { Dictionary };
export { mn };
