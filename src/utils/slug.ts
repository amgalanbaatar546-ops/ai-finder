/**
 * Slug generation.
 *
 * Product names arrive from AI output in any script — Latin, Cyrillic, CJK.
 * Unicode normalisation strips diacritics, and anything that survives outside
 * `[a-z0-9-]` is dropped. A CJK-only name therefore reduces to an empty string,
 * which is why `uniqueSlug` always appends entropy: a URL must exist for every
 * product regardless of the language its name is written in.
 */

/** Combining diacritical marks, left behind by NFKD decomposition. */
const COMBINING_MARKS = /[̀-ͯ]/g;

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** Short, lowercase, collision-resistant suffix. Not cryptographically random. */
function randomSuffix(length = 6): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  let output = "";
  for (let index = 0; index < length; index += 1) {
    output += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return output;
}

export function uniqueSlug(input: string): string {
  const base = slugify(input);
  return base ? `${base}-${randomSuffix()}` : `item-${randomSuffix(10)}`;
}

/**
 * Sequential, human-quotable order reference: `ASF-2026-000123`.
 * The counter is supplied by the caller from a database sequence — generating
 * it here would race under concurrent submissions.
 */
export function formatOrderNumber(sequence: number, date = new Date()): string {
  return `ASF-${date.getUTCFullYear()}-${String(sequence).padStart(6, "0")}`;
}
