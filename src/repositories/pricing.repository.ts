import "server-only";

import type { MembershipTier, Prisma, ShippingMethod } from "@prisma/client";

import { BaseRepository } from "@/repositories/base.repository";
import type { CustomsTerms, ServiceFeeTerms, ShippingBand } from "@/services/pricing.service";

/**
 * Reference-data lookups for the landed-cost engine.
 *
 * Every method here resolves *one row* out of a versioned, banded or prioritised
 * table, and the resolution rules are the interesting part — they are business
 * policy expressed as an `ORDER BY`, and getting one wrong produces a quote
 * that is plausible and wrong rather than an error anybody notices.
 *
 * The engine itself takes these as plain inputs and reads no database, so it
 * stays reproducible from an order snapshot months later.
 */

export interface ShippingBandQuery {
  originCountryCode: string;
  destinationCountryCode: string;
  chargeableWeightKg: Prisma.Decimal;
  /** Narrows to one lane. Omitted, the cheapest matching method wins. */
  method?: ShippingMethod;
}

class PricingRepository extends BaseRepository {
  /**
   * The freight band covering a given weight on a given lane.
   *
   * Bands are seeded contiguous and non-overlapping, so exactly one should
   * match — but `priority DESC` is applied anyway, because that is the
   * mechanism by which a negotiated lane overrides a catch-all without anybody
   * having to delete the catch-all first. Ties break on the cheaper base fee:
   * if two rows genuinely both apply, quoting the higher one loses a sale for
   * no reason.
   */
  async findShippingBand(query: ShippingBandQuery): Promise<ShippingBand | null> {
    const row = await this.db.shippingRate.findFirst({
      where: {
        originCountryCode: query.originCountryCode.toUpperCase(),
        destinationCountryCode: query.destinationCountryCode.toUpperCase(),
        isActive: true,
        ...(query.method ? { method: query.method } : {}),
        minWeightKg: { lte: query.chargeableWeightKg },
        maxWeightKg: { gte: query.chargeableWeightKg },
      },
      orderBy: [{ priority: "desc" }, { baseFee: "asc" }, { pricePerKg: "asc" }],
    });

    if (!row) return null;

    return {
      baseFee: row.baseFee,
      pricePerKg: row.pricePerKg,
      volumetricDivisor: row.volumetricDivisor,
      minTransitDays: row.minTransitDays,
      maxTransitDays: row.maxTransitDays,
      currencyCode: row.currencyCode,
    };
  }

  /**
   * The customs rule in force for an HS code, on a date.
   *
   * Two rules resolve this, in order. **Temporal**: only rows whose window
   * contains `on` are eligible, which is what lets a tariff change be seeded in
   * advance and lets an old order reprice against the rule that actually
   * applied to it. **Specificity**: the longest matching `hsCodePrefix` wins,
   * so `8471` (computers) beats `85` (electronics) beats the `null` fallback.
   *
   * Prefix matching is done in memory over the destination's rules rather than
   * in SQL. The table holds tens of rows per country, and expressing
   * "longest prefix of this value" as a query would need either a `LIKE` per
   * candidate length or a raw expression — both worse than filtering a handful
   * of rows the index already returned.
   */
  async findCustomsRule(
    destinationCountryCode: string,
    hsCode: string | null,
    on: Date = new Date(),
  ): Promise<CustomsTerms | null> {
    const rows = await this.db.customsRule.findMany({
      where: {
        destinationCountryCode: destinationCountryCode.toUpperCase(),
        isActive: true,
        effectiveFrom: { lte: on },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: on } }],
      },
      orderBy: { effectiveFrom: "desc" },
    });

    if (rows.length === 0) return null;

    const digits = (hsCode ?? "").replace(/\D/g, "");

    const eligible = rows.filter(
      (row) => !row.hsCodePrefix || (digits.length > 0 && digits.startsWith(row.hsCodePrefix)),
    );

    if (eligible.length === 0) return null;

    // Longest prefix first; the `null` fallback sorts last with length 0.
    const best = eligible.reduce((winner, candidate) =>
      (candidate.hsCodePrefix?.length ?? 0) > (winner.hsCodePrefix?.length ?? 0)
        ? candidate
        : winner,
    );

    return {
      dutyRate: best.dutyRate,
      vatRate: best.vatRate,
      deMinimisValue: best.deMinimisValue,
      currencyCode: best.currencyCode,
    };
  }

  /**
   * Our commission band for an order value and a membership tier.
   *
   * `maxOrderUsd` is nullable and means "no ceiling", which is why the upper
   * bound is expressed as an `OR` rather than a plain comparison — a `gte` on a
   * null column matches nothing, silently dropping the top band and leaving the
   * largest orders unpriced.
   */
  async findServiceFeeTier(
    membershipTier: MembershipTier,
    orderValueUsd: Prisma.Decimal,
  ): Promise<ServiceFeeTerms | null> {
    const row = await this.db.serviceFeeTier.findFirst({
      where: {
        membershipTier,
        isActive: true,
        minOrderUsd: { lte: orderValueUsd },
        OR: [{ maxOrderUsd: null }, { maxOrderUsd: { gte: orderValueUsd } }],
      },
      // Most specific band first: a row starting at $500 is a better match for a
      // $600 order than one starting at $0.
      orderBy: { minOrderUsd: "desc" },
    });

    if (!row) return null;

    return {
      percentageFee: row.percentageFee,
      flatFee: row.flatFee,
      minFee: row.minFee,
      currencyCode: row.currencyCode,
    };
  }

  /** Marketplace ids by slug, for writing `MarketplaceResult` rows. */
  async findMarketplaceIdsBySlug(): Promise<Map<string, string>> {
    const rows = await this.db.marketplace.findMany({
      where: { isEnabled: true },
      select: { id: true, slug: true },
    });

    return new Map(rows.map((row) => [row.slug, row.id]));
  }
}

export const pricingRepository = new PricingRepository();
