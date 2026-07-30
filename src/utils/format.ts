/**
 * Presentation-layer formatting.
 *
 * These helpers format values that have *already* been computed. They never do
 * arithmetic — money maths belongs in the price engine, on `Decimal` values,
 * where floating point cannot round a customer's total to the wrong tögrög.
 */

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

export function formatCurrency(
  amount: number,
  currency = "MNT",
  options: { locale?: string; compact?: boolean } = {},
): string {
  const { locale = "en-US", compact = false } = options;
  const fractionDigits = CURRENCY_DECIMALS[currency.toUpperCase()] ?? 2;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    // Compact notation moves the significant digits after the decimal point:
    // "1.5M" needs one fraction digit even for a zero-decimal currency like
    // MNT, which would otherwise round ₮1,500,000 to "₮2M". The ISO minor-unit
    // count only governs standard notation.
    ...(compact
      ? { notation: "compact" as const, minimumFractionDigits: 0, maximumFractionDigits: 1 }
      : {
          notation: "standard" as const,
          minimumFractionDigits: fractionDigits,
          maximumFractionDigits: fractionDigits,
        }),
  }).format(amount);
}

export function formatNumber(value: number, locale = "en-US"): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatCompactNumber(value: number, locale = "en-US"): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}

/** Takes a fraction (0.15), renders a percentage ("15%"). */
export function formatPercent(fraction: number, locale = "en-US", digits = 0): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(fraction);
}

export function formatDate(date: Date | string, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
  }).format(typeof date === "string" ? new Date(date) : date);
}

export function formatDateTime(date: Date | string, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(typeof date === "string" ? new Date(date) : date);
}

export function formatRelativeTime(date: Date | string, locale = "en-US"): string {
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

/** "3–7 days" — the delivery estimate shown on every comparison card. */
export function formatDayRange(min?: number | null, max?: number | null): string {
  if (min == null && max == null) return "Estimate unavailable";
  if (min != null && max != null) {
    return min === max ? `${min} days` : `${min}–${max} days`;
  }
  return `${min ?? max} days`;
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
