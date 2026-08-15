/**
 * The foreign-exchange contract.
 *
 * One interface, one implementation per rate source, resolved in `./index.ts`.
 * The interface exists before the second implementation for the same reason the
 * AI one does: rate sources go down, change terms and disagree with each other,
 * and the source that quotes MNT well is not necessarily the one that quotes
 * CNY well. Swapping must be an environment change, not a refactor.
 *
 * Framework-free — no Prisma, no environment, no React — so it is unit-testable
 * without a harness.
 */

/**
 * Rates keyed by currency code, expressed as **exact decimal text** rather than
 * numbers, for the same reason marketplace prices are: these values are
 * multiplied into a total a customer pays, and the conversion from a float back
 * to `Decimal` is precisely the step that introduces the rounding this codebase
 * has ruled out for money. A rate of 3450.12345678 must survive to the eighth
 * place, which is what `Decimal(18,8)` was chosen to hold.
 */
export interface FxRateSet {
  /** The currency every rate is quoted against — USD in this product. */
  baseCurrency: string;
  /** `{ MNT: "3450.00000000", JPY: "157.23000000" }`. */
  rates: Record<string, string>;
  /** When the source last recalculated. Not when we fetched it. */
  quotedAt: Date;
  /** Identifies the source on every `ExchangeRate` row it produces. */
  source: string;
}

export interface FxProvider {
  /** Stable id written to `ExchangeRate.source`, so a bad feed can be traced. */
  readonly source: string;
  /**
   * @param baseCurrency Quote everything against this.
   * @param symbols Currencies wanted. A provider may return more; never fewer
   *   without saying so — a missing symbol is an error, not an empty result,
   *   because a silently absent MNT rate would strand every quote.
   */
  fetchRates(baseCurrency: string, symbols: readonly string[]): Promise<FxRateSet>;
}

/**
 * Currencies the product must be able to convert.
 *
 * MNT because every customer is quoted in it; USD because it is the comparison
 * base; the rest because they are what the source markets price in — a Rakuten
 * offer arrives in JPY and cannot be compared until it is USD.
 */
export const REQUIRED_CURRENCIES = ["MNT", "CNY", "JPY", "KRW", "EUR", "GBP", "SGD"] as const;
