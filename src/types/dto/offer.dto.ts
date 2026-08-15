import type { Availability, MarketplaceSlug, ProductCondition } from "@prisma/client";

/**
 * Marketplace offer DTOs.
 *
 * What crosses the RSC boundary to the comparison UI. Deliberately narrower
 * than `MarketplaceOffer`: the provider payload carries a `raw` field holding
 * the marketplace's entire response, which is invaluable in the database for
 * debugging an adapter and has no business being serialised into the page.
 *
 * **Money is `number` here, and only here.** `Prisma.Decimal` is not
 * serialisable across the boundary, so the mapper converts at the edge — after
 * every calculation is finished and rounded. These values are for display and
 * are never computed with again; anything that re-derives a total must go back
 * to the `Decimal` path on the server.
 */

export interface LandedCostDto {
  /** Every component in tögrög, already whole numbers. */
  itemsSubtotalMnt: number;
  internationalShippingMnt: number;
  customsDutyMnt: number;
  importVatMnt: number;
  serviceFeeMnt: number;
  totalMnt: number;

  transitDaysMin: number;
  transitDaysMax: number;

  /**
   * False when the marketplace never published its own shipping cost. The UI
   * must render such a total as "from ₮X" — a customer shown a firm price who
   * is then invoiced more has been misled, however small the gap.
   */
  hasCompleteShipping: boolean;
  /** True when the parcel was billed on volume rather than mass. */
  billedByVolume: boolean;
}

export interface OfferDto {
  /** Stable within one search; the client sends it back to place an order. */
  id: string;
  marketplace: MarketplaceSlug;
  marketplaceName: string;
  countryCode: string;
  flag: string;

  title: string;
  thumbnailUrl: string | null;
  storeName: string | null;

  /** The marketplace's own price, in its own currency, for disclosure. */
  listPrice: number;
  listCurrency: string;

  availability: Availability;
  condition: ProductCondition;
  ratingAverage: number | null;
  reviewCount: number | null;

  /**
   * `null` when an input was missing — no weight, no freight lane, no rate.
   * The card then shows the listing without a total instead of inventing one.
   */
  landedCost: LandedCostDto | null;
  /** Machine-readable reason `landedCost` is null. The UI switches on this. */
  gap: string | null;
}

export interface OfferComparisonDto {
  offers: OfferDto[];
  /** Marketplaces that were asked and failed, so the UI can say which. */
  unavailableMarketplaces: MarketplaceSlug[];
  /**
   * Marketplaces with no adapter or no credentials — Taobao, Temu and the rest.
   * Named rather than omitted: a customer who knows we did not check Taobao can
   * decide for themselves, where a silently short list just looks complete.
   */
  notSearchedMarketplaces: MarketplaceSlug[];
  /** When the FX rate underlying every tögrög figure was quoted. */
  fxQuotedAt: Date;
  fxUsdToMnt: number;
}
