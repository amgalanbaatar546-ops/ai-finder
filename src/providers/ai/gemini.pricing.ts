/**
 * Gemini token pricing, in USD per 1,000,000 tokens.
 *
 * ⚠️ These are list prices for the paid tier and they change. They exist so
 * every `SearchQuery` row carries a cost estimate the day the feature ships —
 * without one, AI spend is invisible until the invoice arrives. They are an
 * *estimate*: reconcile against the Google Cloud bill before any pricing or
 * margin decision is made on them.
 *
 * Source: https://ai.google.dev/gemini-api/docs/pricing — read 2026-08-06.
 *
 * A model absent from this table yields `null`, not `0` — see `AiUsage.costUsd`.
 * Guessing a price would silently understate the unit cost of every search,
 * which is exactly the error this ledger exists to prevent.
 *
 * Note that the output rate is charged on *thinking* tokens as well as
 * generated text; the provider folds both into `tokensOut` before costing.
 */
interface TokenPrice {
  input: number;
  output: number;
}

const PRICE_PER_MILLION_TOKENS: Record<string, TokenPrice> = {
  // ---- Gemini 3 ----------------------------------------------------------
  "gemini-3.1-flash-lite": { input: 0.25, output: 1.5 },
  "gemini-3.5-flash-lite": { input: 0.3, output: 2.5 },
  "gemini-3.5-flash": { input: 1.5, output: 9 },
  "gemini-3.6-flash": { input: 1.5, output: 7.5 },
  "gemini-3-flash-preview": { input: 0.5, output: 3 },
  // Pro is banded by prompt size (≤200k tokens); a product photo and a page of
  // JSON never approach the upper band, so the lower rate is the one charged.
  "gemini-3.1-pro-preview": { input: 2, output: 12 },

  // ---- Gemini 2 (retired for new API projects; kept for existing ones) ----
  "gemini-2.0-flash": { input: 0.1, output: 0.4 },
  "gemini-2.0-flash-lite": { input: 0.075, output: 0.3 },
  "gemini-2.5-flash": { input: 0.3, output: 2.5 },
  "gemini-2.5-flash-lite": { input: 0.1, output: 0.4 },
  "gemini-2.5-pro": { input: 1.25, output: 10 },
};

/**
 * Model ids arrive with a `models/` prefix from some call sites and with a
 * date or `-latest` suffix from others (`gemini-2.5-flash-preview-09-2025`).
 * Longest-prefix match keeps the table small without mispricing a variant —
 * `-lite` wins over its parent because it is the longer key.
 */
function findPrice(model: string): TokenPrice | null {
  const normalised = model.replace(/^models\//, "").toLowerCase();

  const exact = PRICE_PER_MILLION_TOKENS[normalised];
  if (exact) return exact;

  const prefix = Object.keys(PRICE_PER_MILLION_TOKENS)
    .filter((key) => normalised.startsWith(key))
    .sort((a, b) => b.length - a.length)[0];

  return prefix ? (PRICE_PER_MILLION_TOKENS[prefix] ?? null) : null;
}

/**
 * Cost of one call, or `null` when the model is unpriced here.
 *
 * Rounded to 6 decimal places to match `SearchQuery.aiCostUsd`
 * (`Decimal(12,6)`) — rounding here rather than at the database boundary means
 * the value that is logged is the value that is stored.
 */
export function estimateGeminiCostUsd(
  model: string,
  tokensIn: number | null,
  tokensOut: number | null,
): number | null {
  const price = findPrice(model);
  if (!price) return null;

  const cost = ((tokensIn ?? 0) * price.input + (tokensOut ?? 0) * price.output) / 1_000_000;

  return Math.round(cost * 1_000_000) / 1_000_000;
}
