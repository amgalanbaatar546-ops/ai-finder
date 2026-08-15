import { DEFAULT_LOCALE, LOCALE_TAGS } from "@/i18n/config";

/**
 * Presentation-layer formatting.
 *
 * These helpers format values that have *already* been computed. They never do
 * arithmetic — money maths belongs in the price engine, on `Decimal` values,
 * where floating point cannot round a customer's total to the wrong tögrög.
 *
 * Everything is locale-aware and defaults to Mongolian, so `Intl` supplies the
 * grouping, the currency placement and the calendar wording ("2026 оны 3-р
 * сарын 5", "3 өдрийн өмнө") rather than any of it being hand-written. Never
 * hard-code a separator or a date pattern: they differ per locale, and `Intl`
 * already knows every one of them.
 */

/** BCP 47 tag used when a caller does not supply one. */
const DEFAULT_TAG = LOCALE_TAGS[DEFAULT_LOCALE];

/** ISO 4217 minor units for the currencies we quote in. */
const CURRENCY_DECIMALS: Record<string, number> = {
  MNT: 0,
  JPY: 0,
  KRW: 0,
  USD: 2,
  EUR: 2,
  GBP: 2,
  CNY: 2,
};

/**
 * The glyphs we print ourselves instead of asking `Intl` for.
 *
 * A symbol is the one part of a price that is identity rather than typography,
 * and `Intl` reads it from the runtime's own ICU data — which is not the same
 * everywhere. A runtime carrying no Mongolian currency data falls back to the
 * ISO code, so Node renders "₮ 145,000" while a browser renders "MNT 145,000":
 * the same price in two glyphs, and a hydration mismatch that makes React throw
 * away the server-rendered tree. Pinning the glyph makes the output identical
 * on both sides of the render, and identical for every visitor.
 *
 * Everything else — grouping, decimal separator, where the symbol sits, the
 * compact wording — still comes from `Intl`, because all of that is locale
 * convention rather than our choice.
 */
const CURRENCY_SYMBOLS: Record<string, string> = {
  MNT: "₮",
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  CNY: "¥",
  KRW: "₩",
};

export function formatCurrency(
  amount: number,
  currency = "MNT",
  options: { locale?: string; compact?: boolean } = {},
): string {
  const { locale = DEFAULT_TAG, compact = false } = options;
  const code = currency.toUpperCase();
  const fractionDigits = CURRENCY_DECIMALS[code] ?? 2;
  const symbol = CURRENCY_SYMBOLS[code];

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    // Compact notation moves the significant digits after the decimal point:
    // "1.5 сая" needs one fraction digit even for a zero-decimal currency like
    // MNT, which would otherwise round ₮1,500,000 to "₮2 сая". The ISO
    // minor-unit count only governs standard notation.
    ...(compact
      ? { notation: "compact" as const, minimumFractionDigits: 0, maximumFractionDigits: 1 }
      : {
          notation: "standard" as const,
          minimumFractionDigits: fractionDigits,
          maximumFractionDigits: fractionDigits,
        }),
  })
    .formatToParts(amount)
    .map((part) => {
      if (part.type === "currency" && symbol) return symbol;
      // The space `Intl` sets around the symbol is U+00A0 in some ICU versions
      // and a plain space in others — another mismatch waiting to happen, and a
      // plain space would let a price wrap between the symbol and its digits.
      if (part.type === "literal" && /^\s+$/.test(part.value)) return "\u00a0";
      return part.value;
    })
    .join("");
}

export function formatNumber(value: number, locale = DEFAULT_TAG): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatCompactNumber(value: number, locale = DEFAULT_TAG): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}

/** Takes a fraction (0.15), renders a percentage ("15%"). */
export function formatPercent(fraction: number, locale = DEFAULT_TAG, digits = 0): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(fraction);
}

export function formatDate(date: Date | string, locale = DEFAULT_TAG): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
  }).format(typeof date === "string" ? new Date(date) : date);
}

export function formatDateTime(date: Date | string, locale = DEFAULT_TAG): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(typeof date === "string" ? new Date(date) : date);
}

export function formatRelativeTime(date: Date | string, locale = DEFAULT_TAG): string {
  const target = typeof date === "string" ? new Date(date) : date;
  const deltaSeconds = Math.round((target.getTime() - Date.now()) / 1000);

  const thresholds: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
    ["second", 1],
  ];

  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  for (const [unit, secondsInUnit] of thresholds) {
    if (Math.abs(deltaSeconds) >= secondsInUnit || unit === "second") {
      return formatter.format(Math.round(deltaSeconds / secondsInUnit), unit);
    }
  }

  return formatter.format(0, "second");
}

/**
 * Delivery estimate: "3–7 хоног".
 *
 * The unit word is supplied by the caller from the dictionary rather than
 * baked in — a utility must not contain translatable copy, or the same string
 * ends up hard-coded in a place no translator will ever look.
 */
export function formatDayRange(
  min: number | null | undefined,
  max: number | null | undefined,
  labels: { days: string; unavailable: string },
): string {
  if (min == null && max == null) return labels.unavailable;
  if (min != null && max != null) {
    return min === max ? `${min} ${labels.days}` : `${min}–${max} ${labels.days}`;
  }
  return `${min ?? max} ${labels.days}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Truncates on a word boundary so the ellipsis never lands mid-word. */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const clipped = text.slice(0, maxLength);
  const lastSpace = clipped.lastIndexOf(" ");
  return `${lastSpace > maxLength * 0.6 ? clipped.slice(0, lastSpace) : clipped}…`;
}

export function initialsOf(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0] ?? "?").slice(0, 2).toUpperCase();

  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}
