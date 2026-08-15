import { Prisma } from "@prisma/client";

/**
 * The landed-cost engine.
 *
 * This is the number the entire product is sold on: what a customer in
 * Mongolia will actually pay, all in, for an item listed abroad. Everything
 * else — the AI, the adapters, the UI — exists to feed this function.
 *
 * **Pure by construction.** Every row it needs is resolved by the caller and
 * passed in; it reads no database, no environment and no clock. That is not
 * stylistic: a quote must be reproducible months later from the snapshot stored
 * on the order, and a function that fetches its own inputs cannot be replayed.
 *
 * **Everything is `Decimal`.** Not one intermediate value passes through a JS
 * number. A float rounding error of a hundredth of a cent is invisible in a
 * unit test and becomes a tögrög discrepancy on an invoice, and this service
 * produces the figure a customer agrees to pay.
 */

type Decimal = Prisma.Decimal;
const D = Prisma.Decimal;

/** Money is carried at 4 decimal places, matching every `Decimal(14,4)` column. */
const MONEY_DP = 4;

/**
 * Rounding is half-up throughout, applied only where a value leaves the engine.
 * Half-up rather than banker's rounding because it is what a customer, an
 * accountant and the customs broker all expect, and consistency with the people
 * who will audit these numbers matters more than statistical neutrality over a
 * population of invoices we do not have.
 */
const ROUND_HALF_UP = D.ROUND_HALF_UP;

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

/** The freight band that matched the shipment's chargeable weight. */
export interface ShippingBand {
  baseFee: Decimal;
  pricePerKg: Decimal;
  /** cm³ per kg. 5000 for air freight; larger divisors bill less for bulk. */
  volumetricDivisor: number;
  minTransitDays: number;
  maxTransitDays: number;
  /** Must be USD — the engine works in one currency and refuses to guess. */
  currencyCode: string;
}

export interface CustomsTerms {
  /** Fraction, not a percentage: 0.05 is 5%. */
  dutyRate: Decimal;
  vatRate: Decimal;
  /** Declared value at or below which no duty is charged. */
  deMinimisValue: Decimal;
  currencyCode: string;
}

export interface ServiceFeeTerms {
  /** Fraction of order value. */
  percentageFee: Decimal;
  flatFee: Decimal;
  /** Floor. A $4 order must still cover the work of importing it. */
  minFee: Decimal;
  currencyCode: string;
}

export interface ParcelDimensionsCm {
  length: Decimal;
  width: Decimal;
  height: Decimal;
}

export interface LandedCostInput {
  /** Unit price, already normalised to USD by the FX service. */
  itemPriceUsd: Decimal;
  /**
   * Shipping the marketplace itself charges to our forwarding warehouse, when
   * it quoted one. `null` means unquoted — the total is then an estimate, and
   * `hasCompleteShipping` on the result says so rather than hiding it.
   */
  marketplaceShippingUsd: Decimal | null;
  quantity: number;
  /** Packaged weight. The estimator's input, not the item's net weight. */
  weightKg: Decimal;
  /** Packaged dimensions, when known. Drives volumetric weight. */
  dimensionsCm: ParcelDimensionsCm | null;
  shipping: ShippingBand;
  customs: CustomsTerms;
  serviceFee: ServiceFeeTerms;
  /**
   * USD → MNT, with the operator's FX margin already applied. Pinned onto the
   * result so the quote can be reproduced exactly when the rate has moved.
   */
  fxUsdToMnt: Decimal;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

export interface LandedCostBreakdown {
  /** Goods only, quantity applied, plus any marketplace shipping it quoted. */
  itemsSubtotalUsd: Decimal;
  internationalShippingUsd: Decimal;
  customsDutyUsd: Decimal;
  importVatUsd: Decimal;
  serviceFeeUsd: Decimal;
  totalUsd: Decimal;

  /** The same total in tögrög — the only figure most customers will read. */
  totalMnt: Decimal;
  /** Every component in MNT, for the itemised breakdown the UI shows on tap. */
  itemsSubtotalMnt: Decimal;
  internationalShippingMnt: Decimal;
  customsDutyMnt: Decimal;
  importVatMnt: Decimal;
  serviceFeeMnt: Decimal;

  /** Exactly what was used, so this quote can be recomputed months from now. */
  fxUsdToMnt: Decimal;
  /** Weight actually billed: the greater of actual and volumetric. */
  chargeableWeightKg: Decimal;
  volumetricWeightKg: Decimal | null;
  /** Value duty was assessed on (CIF). Below de minimis, duty is zero. */
  customsValueUsd: Decimal;
  dutyExemptedByDeMinimis: boolean;

  transitDaysMin: number;
  transitDaysMax: number;

  /**
   * Whether every component of this total is a quoted figure rather than an
   * estimate. False when the marketplace did not publish its own shipping cost,
   * which is the one input we cannot derive. The UI must present a `false`
   * quote as "from ₮X", never as a price — a customer who is shown a firm total
   * and then invoiced more has been misled, however small the difference.
   */
  hasCompleteShipping: boolean;
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export class PricingError extends Error {}

/**
 * Quotes one offer, all in, in USD and MNT.
 *
 * Order of operations is the order a customs broker would use, and it is not
 * interchangeable: duty is assessed on the CIF value (goods **plus**
 * international freight), and import VAT is assessed on that value *plus* the
 * duty. Computing VAT on the goods alone — the intuitive reading — understates
 * every quote, by more the heavier the parcel.
 */
export function quoteLandedCost(input: LandedCostInput): LandedCostBreakdown {
  assertUsd(input.shipping.currencyCode, "shipping rate");
  assertUsd(input.customs.currencyCode, "customs rule");
  assertUsd(input.serviceFee.currencyCode, "service fee tier");

  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    throw new PricingError(`quantity must be a positive integer, received ${input.quantity}`);
  }

  const quantity = new D(input.quantity);

  // --- Goods -------------------------------------------------------------
  const goodsUsd = input.itemPriceUsd.times(quantity);
  const marketplaceShippingUsd = input.marketplaceShippingUsd ?? new D(0);
  const itemsSubtotalUsd = goodsUsd.plus(marketplaceShippingUsd);

  // --- Freight -----------------------------------------------------------
  // Volumetric weight bills a light, bulky parcel for the space it occupies in
  // the aircraft rather than its mass. Carriers charge the greater of the two,
  // so quoting the actual weight for a pillow would price it at a fraction of
  // what we will be invoiced.
  const volumetricWeightKg = input.dimensionsCm
    ? input.dimensionsCm.length
        .times(input.dimensionsCm.width)
        .times(input.dimensionsCm.height)
        .dividedBy(input.shipping.volumetricDivisor)
        .toDecimalPlaces(3, ROUND_HALF_UP)
    : null;

  const perParcelWeightKg =
    volumetricWeightKg && volumetricWeightKg.greaterThan(input.weightKg)
      ? volumetricWeightKg
      : input.weightKg;

  // Quantity multiplies the weight: two of the same item is two parcels' worth
  // of freight, not one.
  const chargeableWeightKg = perParcelWeightKg.times(quantity);

  const internationalShippingUsd = money(
    input.shipping.baseFee.plus(input.shipping.pricePerKg.times(chargeableWeightKg)),
  );

  // --- Customs -----------------------------------------------------------
  // CIF: Mongolian customs assess the value of the goods delivered to the
  // border, which includes the freight to get them there.
  const customsValueUsd = money(itemsSubtotalUsd.plus(internationalShippingUsd));

  // De minimis is a threshold, not an allowance: above it the whole value is
  // dutiable, not merely the excess.
  const dutyExemptedByDeMinimis = customsValueUsd.lessThanOrEqualTo(input.customs.deMinimisValue);

  const customsDutyUsd = dutyExemptedByDeMinimis
    ? new D(0)
    : money(customsValueUsd.times(input.customs.dutyRate));

  // VAT is charged on the duty-inclusive value. This is the step most often got
  // wrong, and it is always wrong in the customer's disfavour when discovered
  // at the border rather than at the quote.
  const importVatUsd = money(customsValueUsd.plus(customsDutyUsd).times(input.customs.vatRate));

  // --- Our commission ----------------------------------------------------
  // Charged on the goods, not on the taxes: we take a margin on what we buy,
  // never on what the state collects.
  const computedFeeUsd = goodsUsd
    .times(input.serviceFee.percentageFee)
    .plus(input.serviceFee.flatFee);

  const serviceFeeUsd = money(
    computedFeeUsd.lessThan(input.serviceFee.minFee) ? input.serviceFee.minFee : computedFeeUsd,
  );

  // --- Total -------------------------------------------------------------
  const totalUsd = money(
    itemsSubtotalUsd
      .plus(internationalShippingUsd)
      .plus(customsDutyUsd)
      .plus(importVatUsd)
      .plus(serviceFeeUsd),
  );

  // Each component is converted and rounded independently so the itemised
  // breakdown the customer expands actually adds up to the headline figure.
  // Converting the total separately would leave the parts off by a tögrög or
  // two, which reads as sloppiness precisely where trust is being asked for.
  const itemsSubtotalMnt = toMnt(itemsSubtotalUsd, input.fxUsdToMnt);
  const internationalShippingMnt = toMnt(internationalShippingUsd, input.fxUsdToMnt);
  const customsDutyMnt = toMnt(customsDutyUsd, input.fxUsdToMnt);
  const importVatMnt = toMnt(importVatUsd, input.fxUsdToMnt);
  const serviceFeeMnt = toMnt(serviceFeeUsd, input.fxUsdToMnt);

  const totalMnt = itemsSubtotalMnt
    .plus(internationalShippingMnt)
    .plus(customsDutyMnt)
    .plus(importVatMnt)
    .plus(serviceFeeMnt);

  return {
    itemsSubtotalUsd: money(itemsSubtotalUsd),
    internationalShippingUsd,
    customsDutyUsd,
    importVatUsd,
    serviceFeeUsd,
    totalUsd,

    totalMnt,
    itemsSubtotalMnt,
    internationalShippingMnt,
    customsDutyMnt,
    importVatMnt,
    serviceFeeMnt,

    fxUsdToMnt: input.fxUsdToMnt,
    chargeableWeightKg,
    volumetricWeightKg,
    customsValueUsd,
    dutyExemptedByDeMinimis,

    transitDaysMin: input.shipping.minTransitDays,
    transitDaysMax: input.shipping.maxTransitDays,

    hasCompleteShipping: input.marketplaceShippingUsd !== null,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function money(value: Decimal): Decimal {
  return value.toDecimalPlaces(MONEY_DP, ROUND_HALF_UP);
}

/**
 * MNT has no minor unit — there is no such thing as a fractional tögrög — so
 * every converted figure is rounded to a whole number here rather than being
 * carried at four places and rounded by the formatter. A price the customer
 * cannot be charged should never exist in the breakdown.
 */
function toMnt(usd: Decimal, rate: Decimal): Decimal {
  return usd.times(rate).toDecimalPlaces(0, ROUND_HALF_UP);
}

/**
 * The engine works entirely in USD, which is `FX_BASE_CURRENCY` and the
 * currency every reference table is seeded in. A row denominated in something
 * else is a seeding defect that would otherwise silently produce a quote off by
 * the exchange rate — loudly refusing is the only safe response.
 */
function assertUsd(currencyCode: string, source: string): void {
  if (currencyCode.toUpperCase() !== "USD") {
    throw new PricingError(
      `${source} must be denominated in USD, received ${currencyCode}. ` +
        "The landed-cost engine does not convert reference data.",
    );
  }
}
