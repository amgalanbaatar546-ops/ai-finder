import "server-only";

import { Prisma } from "@prisma/client";

import { mn } from "@/i18n/dictionaries/mn";
import { env } from "@/lib/env";
import { ExternalServiceError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getFxProvider, REQUIRED_CURRENCIES } from "@/providers/fx";
import { exchangeRateRepository, type StoredRate } from "@/repositories/exchange-rate.repository";
import { SettingKey, settingRepository } from "@/repositories/setting.repository";

/**
 * Currency conversion.
 *
 * Two responsibilities that look like one. **Normalisation** turns a
 * marketplace's own currency into USD so a ¥12,800 offer and a $99 offer can be
 * compared at all — that uses the mid-market rate, because it is an internal
 * comparison and adding a margin would distort which marketplace looks cheapest.
 * **Settlement** turns the final USD total into the tögrög figure a customer is
 * quoted — that carries the operator's margin, because we buy dollars at a
 * worse rate than the published one and a quote without that buffer goes
 * underwater between acceptance and purchase.
 *
 * Getting those two backwards is subtle and expensive: margin applied during
 * normalisation would still produce a plausible-looking comparison, just one
 * that recommends the wrong marketplace.
 */

/** Matches the seeded `pricing.fx_margin` row. */
const DEFAULT_FX_MARGIN = 0.02;

/**
 * How old a stored rate may be before a refresh is attempted.
 *
 * Twelve hours because the keyless feed recalculates daily — a shorter window
 * would spend requests re-reading a number that has not moved. The staleness
 * check is deliberately not a hard expiry: an old rate still quotes, a missing
 * one does not.
 */
const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000;

export interface FxRates {
  /** Mid-market, USD → currency. Used to normalise marketplace prices. */
  midMarket: Map<string, Prisma.Decimal>;
  /** USD → MNT with the operator margin applied. What a customer is quoted. */
  settlementUsdToMnt: Prisma.Decimal;
  /** Age of the underlying data, surfaced so the UI can disclose it. */
  quotedAt: Date;
  source: string;
}

export const fxService = {
  /**
   * Every rate a comparison needs, refreshing the store first when it is stale.
   *
   * The refresh is best-effort by design. A rate that is a day old still
   * produces an honest quote; no rate at all produces none, so a feed outage
   * must not take down a search that the database could already have served.
   */
  async getRates(): Promise<FxRates> {
    const base = env.FX_BASE_CURRENCY;
    const settlement = env.FX_SETTLEMENT_CURRENCY;

    let stored = await exchangeRateRepository.findLatestMany(base, REQUIRED_CURRENCIES);

    if (isStale(stored.get(settlement))) {
      stored = (await this.refresh()) ?? stored;
    }

    const settlementRate = stored.get(settlement);

    if (!settlementRate) {
      // Without this one rate there is no tögrög figure, and a comparison
      // priced in six different currencies is not a comparison. This is the one
      // FX failure that has to stop the search.
      logger.error("fx.settlement_rate_missing", { base, settlement });
      throw new ExternalServiceError("fx", mn.errors.fxUnavailable);
    }

    const margin = await this.getMargin();

    return {
      midMarket: new Map([...stored].map(([code, entry]) => [code, entry.rate])),
      // Rounded to the column's eight places so the rate pinned onto an order
      // is exactly the rate the arithmetic used.
      settlementUsdToMnt: settlementRate.rate
        .times(new Prisma.Decimal(1).plus(margin))
        .toDecimalPlaces(8, Prisma.Decimal.ROUND_HALF_UP),
      quotedAt: settlementRate.fetchedAt,
      source: settlementRate.source,
    };
  },

  /**
   * Pulls the feed and appends whatever it returned.
   *
   * Returns `null` rather than throwing when the source is unreachable: the
   * caller has a stored rate to fall back on, and this is also the entry point
   * for the Phase 5 scheduled job, which must log a failure and move on rather
   * than crash a cron worker.
   */
  async refresh(): Promise<Map<string, StoredRate> | null> {
    const base = env.FX_BASE_CURRENCY;
    const provider = getFxProvider();

    try {
      const set = await provider.fetchRates(base, REQUIRED_CURRENCIES);

      const written = await exchangeRateRepository.appendMany(
        Object.entries(set.rates).map(([quoteCode, rate]) => ({
          baseCode: set.baseCurrency,
          quoteCode,
          rate,
          fetchedAt: set.quotedAt,
          source: set.source,
        })),
      );

      logger.info("fx.refreshed", {
        base,
        source: set.source,
        quotedAt: set.quotedAt,
        currencies: Object.keys(set.rates).length,
        written,
      });

      return await exchangeRateRepository.findLatestMany(base, REQUIRED_CURRENCIES);
    } catch (error) {
      logger.error("fx.refresh_failed", { base, error });
      return null;
    }
  },

  /**
   * Converts a marketplace price into USD at the mid-market rate.
   *
   * Rates are quoted USD → currency, so converting *into* USD is a division.
   * Carried at eight places before being rounded to four by the pricing engine,
   * so the rounding happens once, at the end, rather than at every hop.
   */
  convertToUsd(
    amount: Prisma.Decimal,
    currencyCode: string,
    rates: FxRates,
  ): Prisma.Decimal | null {
    const code = currencyCode.toUpperCase();

    if (code === env.FX_BASE_CURRENCY) return amount;

    const rate = rates.midMarket.get(code);

    // A currency we hold no rate for yields null rather than an unconverted
    // number. Treating ¥12,800 as $12,800 would put a Rakuten offer at the top
    // of a "cheapest" list by a factor of 150.
    if (!rate || rate.lessThanOrEqualTo(0)) {
      logger.warn("fx.no_rate_for_currency", { currencyCode: code });
      return null;
    }

    return amount.dividedBy(rate).toDecimalPlaces(8, Prisma.Decimal.ROUND_HALF_UP);
  },

  /** The operator's spread, as a fraction. Degrades to the seeded default. */
  async getMargin(): Promise<number> {
    const margin = await settingRepository.getNumber(SettingKey.FX_MARGIN, DEFAULT_FX_MARGIN);

    // A negative margin would quote below cost and a runaway one would quote
    // nonsense; both are reachable by an admin typo, so the lever is bounded
    // here rather than trusted.
    if (!Number.isFinite(margin) || margin < 0 || margin > 0.5) {
      logger.warn("fx.margin_out_of_range", { margin, applied: DEFAULT_FX_MARGIN });
      return DEFAULT_FX_MARGIN;
    }

    return margin;
  },
};

function isStale(rate: StoredRate | undefined): boolean {
  return !rate || Date.now() - rate.fetchedAt.getTime() > REFRESH_AFTER_MS;
}
