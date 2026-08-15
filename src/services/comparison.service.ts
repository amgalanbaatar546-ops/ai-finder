import "server-only";

import type { MembershipTier, Prisma } from "@prisma/client";

import { MARKETPLACES } from "@/constants/marketplaces";
import { logger } from "@/lib/logger";
import { getMarketplaceProviders, searchMarketplaces } from "@/providers/marketplaces";
import type { MarketplaceOffer } from "@/providers/marketplaces/types";
import { productRepository } from "@/repositories/product.repository";
import { type PricedOffer, quoteService } from "@/services/quote.service";
import type { LandedCostDto, OfferComparisonDto, OfferDto } from "@/types/dto/offer.dto";

/**
 * The price comparison, end to end.
 *
 * Takes a product we have already identified and a phrase to search it by, asks
 * every credentialed marketplace at once, prices what comes back as a landed
 * cost in tögrög, and returns it ready to render. This is the service that
 * replaces sending the customer to somebody else's website.
 *
 * Two things it is careful about, both of which are honesty rather than
 * engineering. It reports the marketplaces it **could not** ask — a short list
 * that looks complete is worse than a longer one with gaps named. And it never
 * substitutes a plausible number for a missing one: an offer that cannot be
 * priced arrives with `landedCost: null` and a reason.
 */

/** Offers to show per search. Beyond this the customer is scrolling, not choosing. */
const MAX_OFFERS = 12;

/** Per-marketplace ceiling before pricing; the cheapest survive the merge. */
const PER_MARKETPLACE_LIMIT = 8;

export interface CompareOffersInput {
  productId: string;
  /** The phrase to search marketplaces by — an AI-written product title. */
  query: string;
  membershipTier: MembershipTier;
}

export const comparisonService = {
  async compare(input: CompareOffersInput): Promise<OfferComparisonDto> {
    const product = await productRepository.findPricingInputs(input.productId);

    const { offers, failures } = await searchMarketplaces(input.query, {
      limit: PER_MARKETPLACE_LIMIT,
    });

    const { priced, rates } = await quoteService.priceOffers(
      offers,
      {
        weightKg: product?.weightKg ?? null,
        dimensionsCm: toDimensions(product),
        hsCode: product?.hsCode ?? null,
      },
      input.membershipTier,
    );

    const asked = new Set(getMarketplaceProviders().map((provider) => provider.slug));
    const failed = new Set(failures.map((failure) => failure.marketplace));

    logger.info("comparison.completed", {
      productId: input.productId,
      asked: asked.size,
      offers: offers.length,
      shown: Math.min(priced.length, MAX_OFFERS),
      failed: failed.size,
    });

    return {
      offers: priced.slice(0, MAX_OFFERS).map(toOfferDto),
      unavailableMarketplaces: [...failed],
      // Everything in the registry we did not ask at all: no adapter, or an
      // adapter with no credentials. Both are "we did not check here", which is
      // what the customer needs to know; which of the two it is belongs in the
      // admin panel, not on a product page.
      notSearchedMarketplaces: MARKETPLACES.map((entry) => entry.slug).filter(
        (slug) => !asked.has(slug),
      ),
      fxQuotedAt: rates.quotedAt,
      fxUsdToMnt: rates.settlementUsdToMnt.toNumber(),
    };
  },
};

// ---------------------------------------------------------------------------
// Mapping
// ---------------------------------------------------------------------------

const MARKETPLACE_META = new Map(MARKETPLACES.map((entry) => [entry.slug, entry]));

function toOfferDto(priced: PricedOffer): OfferDto {
  const { offer } = priced;
  const meta = MARKETPLACE_META.get(offer.marketplace);

  return {
    id: offerId(offer),
    marketplace: offer.marketplace,
    marketplaceName: meta?.name ?? offer.marketplace,
    countryCode: offer.countryCode,
    flag: meta?.flag ?? "",

    title: offer.title,
    thumbnailUrl: offer.thumbnailUrl,
    storeName: offer.storeName,

    // Display only. Parsed from the exact decimal text at the very last step,
    // after every calculation that mattered has already been done on `Decimal`.
    listPrice: Number(offer.price),
    listCurrency: offer.currencyCode,

    availability: offer.availability,
    condition: offer.condition,
    ratingAverage: offer.ratingAverage,
    reviewCount: offer.reviewCount,

    landedCost: priced.landedCost ? toLandedCostDto(priced) : null,
    gap: priced.gap,
  };
}

function toLandedCostDto(priced: PricedOffer): LandedCostDto | null {
  const cost = priced.landedCost;
  if (!cost) return null;

  return {
    itemsSubtotalMnt: cost.itemsSubtotalMnt.toNumber(),
    internationalShippingMnt: cost.internationalShippingMnt.toNumber(),
    customsDutyMnt: cost.customsDutyMnt.toNumber(),
    importVatMnt: cost.importVatMnt.toNumber(),
    serviceFeeMnt: cost.serviceFeeMnt.toNumber(),
    totalMnt: cost.totalMnt.toNumber(),
    transitDaysMin: cost.transitDaysMin,
    transitDaysMax: cost.transitDaysMax,
    hasCompleteShipping: cost.hasCompleteShipping,
    billedByVolume: Boolean(
      cost.volumetricWeightKg && cost.volumetricWeightKg.equals(cost.chargeableWeightKg),
    ),
  };
}

/**
 * A stable id for one offer within one comparison.
 *
 * Derived rather than random so the same listing keeps the same id when the
 * customer refreshes, which is what makes a selection survive a re-render.
 * Falls back to the URL when the marketplace published no id of its own —
 * Rakuten's `itemCode` is always present, but the contract allows null.
 */
function offerId(offer: MarketplaceOffer): string {
  return `${offer.marketplace}:${offer.externalId ?? offer.url}`;
}

function toDimensions(
  product: {
    lengthCm: Prisma.Decimal | null;
    widthCm: Prisma.Decimal | null;
    heightCm: Prisma.Decimal | null;
  } | null,
) {
  if (!product?.lengthCm || !product.widthCm || !product.heightCm) return null;

  return { length: product.lengthCm, width: product.widthCm, height: product.heightCm };
}
