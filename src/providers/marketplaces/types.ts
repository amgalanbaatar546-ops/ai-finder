import type { Availability, MarketplaceSlug, ProductCondition } from "@prisma/client";

/**
 * The marketplace search contract.
 *
 * One interface, one implementation per marketplace, resolved from whichever
 * credentials are present (see `./index.ts`). The interface is deliberately
 * narrow — a marketplace answers exactly one question here: *given this search
 * phrase, what are you selling and for how much?* Everything downstream
 * (landed-cost maths, ranking, caching) is our own logic and does not belong in
 * an adapter, because it must produce identical numbers regardless of which
 * marketplace an offer came from.
 *
 * Everything here is framework-free — no React, no Next.js, no Prisma client,
 * no environment access — so the provider layer is unit-testable without a
 * harness and this module is safe to import from a Client Component.
 *
 * **What an adapter must never do:** invent a price, guess at a field the
 * marketplace did not return, or fall back to another source. A `null` is
 * information; a fabricated number becomes a quote we are contractually on the
 * hook for once a customer accepts it.
 */

/**
 * One live offer from one marketplace.
 *
 * Shaped to fill `MarketplaceResult` without a translation step in between —
 * the field names match the Prisma model deliberately, so the ingest path is a
 * mapping and not a re-interpretation.
 *
 * **Money is a string, not a number, and that is the important decision here.**
 * Every field that becomes a Postgres `numeric` carries the exact decimal text
 * the marketplace sent (`"129.99"`, `"12800"`). Parsing it to a JS `number`
 * first would round it through binary floating point before `Decimal` ever sees
 * it — the one place the codebase has ruled out for money, and the round trip
 * would happen at the boundary where it is hardest to notice. eBay already
 * quotes prices as strings for this reason; integer-priced marketplaces are
 * stringified rather than the reverse.
 *
 * Ratings and counts stay `number` — they are display values, never arithmetic
 * a customer is billed for.
 */
export interface MarketplaceOffer {
  marketplace: MarketplaceSlug;
  /** Marketplace-native id (ASIN, eBay item id, Rakuten item code). */
  externalId: string | null;
  title: string;
  /** The listing's own public page. Always what a customer would open. */
  url: string;
  thumbnailUrl: string | null;
  /** The shop or storefront within the marketplace, when it has one. */
  storeName: string | null;
  /** ISO 3166-1 alpha-2 the item ships *from*, which drives the freight lane. */
  countryCode: string;

  /** Exact decimal text, in `currencyCode`. Never converted by the adapter. */
  price: string;
  currencyCode: string;
  /**
   * `null` means "the marketplace did not tell us", which is not the same as
   * free. `shippingIncluded` is the only field that asserts free delivery, and
   * only when the marketplace states it — the difference decides whether the
   * landed-cost engine may quote a total or must mark it an estimate.
   */
  shippingCost: string | null;
  shippingIncluded: boolean;

  availability: Availability;
  condition: ProductCondition;

  sellerName: string | null;
  /** Normalised to 0–5, whatever scale the marketplace publishes natively. */
  sellerRating: number | null;
  ratingAverage: number | null;
  reviewCount: number | null;

  /**
   * Paid placement. Kept because ranking must be able to demote it: a sponsored
   * result that outranks a genuinely cheaper one would make "cheapest price
   * worldwide" false, which is the single claim the product is sold on.
   */
  isSponsored: boolean;

  /** Untouched provider payload → `MarketplaceResult.raw`, for adapter debugging. */
  raw: unknown;
}

/**
 * Per-call telemetry, mirroring `AiUsage`. Marketplace APIs are rate-limited
 * rather than billed per call, so what matters operationally is request count
 * and latency — a comparison is only as fast as its slowest adapter, and this
 * is what identifies which one to drop from the synchronous path.
 */
export interface MarketplaceUsage {
  marketplace: MarketplaceSlug;
  latencyMs: number;
  /** HTTP requests actually made, including any token refresh. */
  requestCount: number;
  /** Total matches the marketplace claims, not the number returned. */
  totalMatches: number | null;
}

export interface MarketplaceSearchOptions {
  /** Offers to return. Adapters clamp to their own API ceiling. */
  limit?: number;
  /** Caller-owned cancellation, combined with the adapter's own timeout. */
  signal?: AbortSignal;
}

export interface MarketplaceSearchResult {
  offers: MarketplaceOffer[];
  usage: MarketplaceUsage;
}

export interface MarketplaceProvider {
  /** Matches the Prisma enum, so results are written without a mapping table. */
  readonly slug: MarketplaceSlug;
  /** Where this marketplace ships from — the default freight lane for its offers. */
  readonly countryCode: string;
  search(query: string, options?: MarketplaceSearchOptions): Promise<MarketplaceSearchResult>;
}

/**
 * Default offers per marketplace. Small on purpose: the customer compares a
 * handful of prices, not a catalogue, and every extra row is one more payload
 * to normalise, cache and render for an offer nobody scrolls to.
 */
export const DEFAULT_OFFER_LIMIT = 10;

/**
 * How long a fetched offer stays usable → `MarketplaceResult.expiresAt`.
 *
 * Marketplace prices move on promotions rather than continuously, so an hour is
 * fresh enough to quote honestly and long enough that the second customer to
 * search a popular item costs us no request against a rate-limited API. An
 * expired row is not deleted — it still serves `PriceSnapshot` history.
 */
export const OFFER_TTL_MS = 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Shared normalisation
// ---------------------------------------------------------------------------

/**
 * Accepts the decimal text a marketplace sent and returns it only if it is a
 * number `Decimal` can take losslessly. Anything else — `"Free"`, `"see
 * description"`, `NaN`, a negative — becomes `null`.
 *
 * Deliberately *not* a parse: the string is validated and passed through
 * unchanged, so no rounding happens between the marketplace and Postgres.
 */
export function toDecimalString(value: unknown): string | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? String(value) : null;
  }

  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  // Plain decimal only. Scientific notation and thousands separators are
  // rejected rather than cleaned up, because a marketplace that starts sending
  // "1,299.00" has changed its contract and should fail visibly, not silently
  // become 1.00.
  return /^\d+(\.\d+)?$/.test(trimmed) ? trimmed : null;
}

/** Clamps a rating onto the 0–5 scale `MarketplaceResult` stores. */
export function toRating(value: unknown, scaleMax = 5): number | null {
  const parsed = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof parsed !== "number" || !Number.isFinite(parsed) || parsed < 0) return null;

  const normalised = scaleMax === 5 ? parsed : (parsed / scaleMax) * 5;
  return Math.min(5, Math.round(normalised * 100) / 100);
}

/** Non-negative integer, or `null`. Used for review counts. */
export function toCount(value: unknown): number | null {
  const parsed = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof parsed !== "number" || !Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
}

/** Trimmed, or `null` for anything blank — never an empty string in the database. */
export function toText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
