import "server-only";

import { Prisma } from "@prisma/client";

import { BaseRepository } from "@/repositories/base.repository";

/**
 * Data access for exchange rates.
 *
 * `ExchangeRate` is **append-only**. A rate is never updated in place, because
 * every quote and every order pins the rate it used: overwriting last Tuesday's
 * USD→MNT would silently change what a customer agreed to pay, and a support
 * conversation about that order could no longer be reconstructed. Rows
 * accumulate; the newest one wins on read.
 *
 * A note on `fetchedAt`, which carries the unique constraint: we store the time
 * the **source** last recalculated, not the time we called it. That is what
 * makes the constraint useful — an hourly refresh job against a daily feed
 * writes the same `fetchedAt` and is deduplicated, instead of accumulating
 * twenty-four identical rows a day and making "latest" ambiguous.
 */

export interface StoredRate {
  rate: Prisma.Decimal;
  fetchedAt: Date;
  source: string;
}

export interface RateToStore {
  baseCode: string;
  quoteCode: string;
  /** Exact decimal text from the provider — never a float. */
  rate: string;
  /** When the source quoted it. */
  fetchedAt: Date;
  source: string;
}

class ExchangeRateRepository extends BaseRepository {
  /**
   * The most recent rate for a pair, or `null` when the feed has never run.
   *
   * Ordered by `fetchedAt` rather than by insertion: a backfill or a retry can
   * write an older quote after a newer one, and "latest" has to mean latest as
   * the market saw it, not as our job happened to insert it.
   */
  async findLatest(baseCode: string, quoteCode: string): Promise<StoredRate | null> {
    const row = await this.db.exchangeRate.findFirst({
      where: { baseCode: baseCode.toUpperCase(), quoteCode: quoteCode.toUpperCase() },
      orderBy: [{ fetchedAt: "desc" }, { id: "desc" }],
      select: { rate: true, fetchedAt: true, source: true },
    });

    return row ?? null;
  }

  /** Latest rate for several pairs at once, keyed by quote currency. */
  async findLatestMany(
    baseCode: string,
    quoteCodes: readonly string[],
  ): Promise<Map<string, StoredRate>> {
    const base = baseCode.toUpperCase();
    const wanted = quoteCodes.map((code) => code.toUpperCase());

    if (wanted.length === 0) return new Map();

    // One query for every pair, newest first, then first-wins in the loop. A
    // per-currency `DISTINCT ON` would be tighter SQL, but this table holds one
    // row per currency per refresh and the index already covers the ordering.
    const rows = await this.db.exchangeRate.findMany({
      where: { baseCode: base, quoteCode: { in: wanted } },
      orderBy: [{ fetchedAt: "desc" }, { id: "desc" }],
      select: { quoteCode: true, rate: true, fetchedAt: true, source: true },
    });

    const latest = new Map<string, StoredRate>();

    for (const row of rows) {
      if (latest.has(row.quoteCode)) continue;
      latest.set(row.quoteCode, {
        rate: row.rate,
        fetchedAt: row.fetchedAt,
        source: row.source,
      });
    }

    return latest;
  }

  /**
   * Appends a batch of rates.
   *
   * `skipDuplicates` because the unique key is (base, quote, fetchedAt) and the
   * feed republishes the same timestamp until it recalculates — a refresh job
   * running hourly against a daily source would otherwise fail most of its runs
   * on a constraint violation that means nothing worse than "no new data".
   */
  async appendMany(rates: readonly RateToStore[]): Promise<number> {
    if (rates.length === 0) return 0;

    const result = await this.db.exchangeRate.createMany({
      data: rates.map((entry) => ({
        baseCode: entry.baseCode.toUpperCase(),
        quoteCode: entry.quoteCode.toUpperCase(),
        // Constructed from the provider's exact text, so the value stored is
        // the value quoted, to the last of the eight decimal places the column
        // holds.
        rate: new Prisma.Decimal(entry.rate),
        fetchedAt: entry.fetchedAt,
        source: entry.source,
      })),
      skipDuplicates: true,
    });

    return result.count;
  }
}

export const exchangeRateRepository = new ExchangeRateRepository();
