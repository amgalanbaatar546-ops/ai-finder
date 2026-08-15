import "server-only";

import { type MembershipTier, Prisma } from "@prisma/client";

import { logger } from "@/lib/logger";
import type { MarketplaceOffer } from "@/providers/marketplaces/types";
import { pricingRepository } from "@/repositories/pricing.repository";
import { fxService, type FxRates } from "@/services/fx.service";
import {
  type LandedCostBreakdown,
  type ParcelDimensionsCm,
  quoteLandedCost,
} from "@/services/pricing.service";

/**
 * Turns marketplace offers into landed costs.
 *
 * The seam between "what the listing says" and "what this will cost you": it
 * resolves the reference rows each offer needs, normalises the price into USD,
 * and hands the pure engine its inputs. Nothing here does money arithmetic
 * beyond currency conversion — that all lives in `pricing.service.ts`, which is
 * reproducible from an order snapshot precisely because it reads nothing.
 *
 * Every failure is per-offer. One marketplace shipping from a country with no
 * freight lane must not blank out the comparison; that offer loses its quote
 * and says so, and the others still price.
 */

const DESTINATION_COUNTRY_CODE = "MN";

/** Why an offer could not be quoted. Machine-readable; the UI translates it. */
export type QuoteGap =
  "NO_WEIGHT" | "NO_FX_RATE" | "NO_SHIPPING_LANE" | "NO_CUSTOMS_RULE" | "NO_FEE_TIER";

export interface PricedOffer {
  offer: MarketplaceOffer;
  /** The offer's own price in USD, for ranking. `null` when unconvertible. */
  itemPriceUsd: Prisma.Decimal | null;
  /** Full landed cost, or `null` when an input was missing. */
  landedCost: LandedCostBreakdown | null;
  /** Set when `landedCost` is null. Exactly one reason, the first encountered. */
  gap: QuoteGap | null;
}

export interface QuoteProductInput {
  /** Packaged weight from the AI identification. Without it there is no freight. */
  weightKg: Prisma.Decimal | null;
  dimensionsCm: ParcelDimensionsCm | null;
  hsCode: string | null;
}

export const quoteService = {
  /**
   * Prices every offer, cheapest landed cost first.
   *
   * Sorting happens **here** rather than in the adapters or the fan-out,
   * because this is the first point at which the offers are comparable at all —
   * before conversion they are in six currencies, and before the landed cost
   * they omit the shipping and duty that routinely reorder them. A $60 item
   * from China frequently beats a $45 one from Japan once freight is included,
   * and showing the $45 first would be false.
   */
  async priceOffers(
    offers: readonly MarketplaceOffer[],
    product: QuoteProductInput,
    membershipTier: MembershipTier,
  ): Promise<{ priced: PricedOffer[]; rates: FxRates }> {
    const rates = await fxService.getRates();

    const priced = await Promise.all(
      offers.map((offer) => priceOne(offer, product, membershipTier, rates)),
    );

    priced.sort(compareByLandedCost);

    logger.info("quote.offers_priced", {
      offers: offers.length,
      quoted: priced.filter((entry) => entry.landedCost !== null).length,
      gaps: priced.filter((entry) => entry.gap !== null).map((entry) => entry.gap),
    });

    return { priced, rates };
  },
};

async function priceOne(
  offer: MarketplaceOffer,
  product: QuoteProductInput,
  membershipTier: MembershipTier,
  rates: FxRates,
): Promise<PricedOffer> {
  const itemPriceUsd = fxService.convertToUsd(
    new Prisma.Decimal(offer.price),
    offer.currencyCode,
    rates,
  );

  if (!itemPriceUsd) return { offer, itemPriceUsd: null, landedCost: null, gap: "NO_FX_RATE" };

  // The marketplace's own shipping leg. `null` stays null through the whole
  // chain — the engine reports the quote as incomplete rather than assuming
  // free delivery, and the UI shows "from" rather than a firm price.
  const marketplaceShippingUsd =
    offer.shippingCost === null
      ? null
      : fxService.convertToUsd(new Prisma.Decimal(offer.shippingCost), offer.currencyCode, rates);

  if (!product.weightKg || product.weightKg.lessThanOrEqualTo(0)) {
    // Freight is weight-banded, so an unknown weight means no shipping cost, no
    // customs value and therefore no total. Guessing a kilo here would produce
    // a number indistinguishable from a real quote, which is the worst of the
    // available options.
    return { offer, itemPriceUsd, landedCost: null, gap: "NO_WEIGHT" };
  }

  const shipping = await resolveShippingBand(
    offer.countryCode,
    product.weightKg,
    product.dimensionsCm,
  );

  if (!shipping) return { offer, itemPriceUsd, landedCost: null, gap: "NO_SHIPPING_LANE" };

  const customs = await pricingRepository.findCustomsRule(DESTINATION_COUNTRY_CODE, product.hsCode);

  if (!customs) return { offer, itemPriceUsd, landedCost: null, gap: "NO_CUSTOMS_RULE" };

  const serviceFee = await pricingRepository.findServiceFeeTier(membershipTier, itemPriceUsd);

  if (!serviceFee) return { offer, itemPriceUsd, landedCost: null, gap: "NO_FEE_TIER" };

  const landedCost = quoteLandedCost({
    itemPriceUsd,
    marketplaceShippingUsd,
    quantity: 1,
    weightKg: product.weightKg,
    dimensionsCm: product.dimensionsCm,
    shipping,
    customs,
    serviceFee,
    fxUsdToMnt: rates.settlementUsdToMnt,
  });

  return { offer, itemPriceUsd, landedCost, gap: null };
}

/**
 * Finds the freight band, resolving the circularity between the band and the
 * weight it is chosen by.
 *
 * Volumetric weight depends on the band's `volumetricDivisor`, but the band is
 * selected by weight — so the first lookup uses the actual weight, and if the
 * band it returns implies a *larger* chargeable weight, the lookup is repeated
 * once against that. One retry, not a loop: divisors differ between air and sea
 * by a factor well under two, so a second hop cannot cascade, and an unbounded
 * loop over reference data is a hang waiting for a bad seed.
 */
async function resolveShippingBand(
  originCountryCode: string,
  weightKg: Prisma.Decimal,
  dimensionsCm: ParcelDimensionsCm | null,
) {
  const first = await pricingRepository.findShippingBand({
    originCountryCode,
    destinationCountryCode: DESTINATION_COUNTRY_CODE,
    chargeableWeightKg: weightKg,
  });

  if (!first || !dimensionsCm) return first;

  const volumetric = dimensionsCm.length
    .times(dimensionsCm.width)
    .times(dimensionsCm.height)
    .dividedBy(first.volumetricDivisor)
    .toDecimalPlaces(3, Prisma.Decimal.ROUND_HALF_UP);

  if (volumetric.lessThanOrEqualTo(weightKg)) return first;

  const second = await pricingRepository.findShippingBand({
    originCountryCode,
    destinationCountryCode: DESTINATION_COUNTRY_CODE,
    chargeableWeightKg: volumetric,
  });

  // Falling back to the first band is deliberate: a bulky parcel whose
  // volumetric weight lands outside every seeded band still gets the honest
  // per-kilo rate of the band it does match, rather than no quote at all.
  return second ?? first;
}

/**
 * Cheapest landed cost first; unquotable offers last.
 *
 * An offer we could not price is not "free" and must never sort above one we
 * could — it sorts to the bottom, where the UI presents it as a listing without
 * a total rather than as a bargain.
 */
function compareByLandedCost(a: PricedOffer, b: PricedOffer): number {
  if (a.landedCost && b.landedCost) {
    return a.landedCost.totalUsd.comparedTo(b.landedCost.totalUsd);
  }

  if (a.landedCost) return -1;
  if (b.landedCost) return 1;

  // Neither could be quoted: fall back to the raw USD price so the order is at
  // least stable and meaningful, rather than whatever the adapters returned.
  if (a.itemPriceUsd && b.itemPriceUsd) return a.itemPriceUsd.comparedTo(b.itemPriceUsd);
  if (a.itemPriceUsd) return -1;
  if (b.itemPriceUsd) return 1;

  return 0;
}
