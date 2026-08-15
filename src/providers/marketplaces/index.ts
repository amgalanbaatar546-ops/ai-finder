import "server-only";

import type { MarketplaceSlug } from "@prisma/client";

import { env } from "@/lib/env";
import { toAppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

import { EbayMarketplaceProvider } from "./ebay.provider";
import { RakutenMarketplaceProvider } from "./rakuten.provider";
import type {
  MarketplaceOffer,
  MarketplaceProvider,
  MarketplaceSearchOptions,
  MarketplaceUsage,
} from "./types";

/**
 * Marketplace provider resolution and fan-out.
 *
 * **A marketplace is wired only when its credentials are present.** Unlike the
 * AI layer — where exactly one provider serves every request and a missing key
 * is a deployment defect — marketplaces are additive: each one that is
 * configured contributes prices, and each one that is not simply does not
 * appear. A missing eBay key must therefore degrade the comparison rather than
 * fail it, because the alternative is that one unconfigured integration takes
 * down the whole search.
 *
 * This is also the boundary where the registry in `src/constants/marketplaces.ts`
 * stops being a claim and starts being a fact: a marketplace listed there as
 * `IMPLEMENTED` has a class in this directory, and a marketplace that has one
 * still returns nothing until an operator supplies its credentials. Nothing
 * here ever invents an offer to fill the gap.
 */

let cached: MarketplaceProvider[] | null = null;

/**
 * Every marketplace that can return live prices right now — implemented *and*
 * credentialed. Ordering is stable (eBay, then Rakuten) so logs and tests read
 * consistently; it carries no ranking meaning, because ranking happens on
 * landed cost after FX normalisation, not on which adapter answered first.
 */
export function getMarketplaceProviders(): MarketplaceProvider[] {
  cached ??= createMarketplaceProviders();
  return cached;
}

function createMarketplaceProviders(): MarketplaceProvider[] {
  const providers: MarketplaceProvider[] = [];

  if (env.EBAY_CLIENT_ID && env.EBAY_CLIENT_SECRET) {
    providers.push(
      new EbayMarketplaceProvider({
        clientId: env.EBAY_CLIENT_ID,
        clientSecret: env.EBAY_CLIENT_SECRET,
        baseUrl: env.EBAY_API_BASE_URL,
        marketplaceId: env.EBAY_MARKETPLACE_ID,
      }),
    );
  }

  if (env.RAKUTEN_APPLICATION_ID) {
    providers.push(
      new RakutenMarketplaceProvider({
        applicationId: env.RAKUTEN_APPLICATION_ID,
        affiliateId: env.RAKUTEN_AFFILIATE_ID,
      }),
    );
  }

  logger.info("marketplace.providers_resolved", {
    configured: providers.map((provider) => provider.slug),
    count: providers.length,
  });

  return providers;
}

/** Whether any marketplace can currently return a live price at all. */
export function hasLiveMarketplaces(): boolean {
  return getMarketplaceProviders().length > 0;
}

// ---------------------------------------------------------------------------
// Fan-out
// ---------------------------------------------------------------------------

/** One marketplace that was asked and could not answer. */
export interface MarketplaceFailure {
  marketplace: MarketplaceSlug;
  /** Stable error code, for the UI. Never a message — those are translated. */
  code: string;
  /** Developer-facing detail. Logged, never rendered. */
  detail: string;
}

export interface MarketplaceFanOutResult {
  /**
   * Every offer from every marketplace that answered, in provider order.
   *
   * Deliberately **not** sorted by price. Offers arrive in several currencies
   * and comparing them requires the FX rates and landed-cost maths that live
   * upstream — sorting on the raw `price` here would put a ¥12,800 item below a
   * $99 one and call it cheaper. Each adapter has already sorted its own
   * results by its own currency, which is the most that can be honestly done
   * before normalisation.
   */
  offers: MarketplaceOffer[];
  usages: MarketplaceUsage[];
  /**
   * Marketplaces that were asked and failed. Surfaced rather than swallowed so
   * the UI can say "eBay did not respond" instead of implying eBay had nothing
   * — the difference between an outage and an empty catalogue matters to a
   * customer deciding whether to search again.
   */
  failures: MarketplaceFailure[];
}

/**
 * Asks every configured marketplace at once and returns whatever answered.
 *
 * `allSettled`, not `all`: a comparison across five marketplaces where one is
 * rate-limited must still show the other four. A rejected adapter becomes a
 * `failure` entry, which is a result the UI can render, not an exception that
 * discards the work the others did.
 */
export async function searchMarketplaces(
  query: string,
  options?: MarketplaceSearchOptions,
): Promise<MarketplaceFanOutResult> {
  const providers = getMarketplaceProviders();

  if (providers.length === 0) {
    // Not an error. Before any marketplace is credentialed the product still
    // works — it shows the customer the search links from the registry — so
    // this returns empty and lets the caller fall back to them.
    logger.warn("marketplace.no_providers_configured");
    return { offers: [], usages: [], failures: [] };
  }

  const settled = await Promise.allSettled(
    providers.map((provider) => provider.search(query, options)),
  );

  const offers: MarketplaceOffer[] = [];
  const usages: MarketplaceUsage[] = [];
  const failures: MarketplaceFailure[] = [];

  settled.forEach((outcome, index) => {
    // Index-aligned with `providers` by construction: `allSettled` preserves
    // input order, and the array is not mutated in between.
    const provider = providers[index];
    if (!provider) return;

    if (outcome.status === "fulfilled") {
      offers.push(...outcome.value.offers);
      usages.push(outcome.value.usage);
      return;
    }

    const error = toAppError(outcome.reason);
    logger.warn("marketplace.search_failed", {
      marketplace: provider.slug,
      code: error.code,
      error,
    });

    failures.push({
      marketplace: provider.slug,
      code: error.code,
      detail: error.message,
    });
  });

  logger.info("marketplace.fan_out_complete", {
    query: query.slice(0, 120),
    asked: providers.length,
    answered: usages.length,
    failed: failures.length,
    offers: offers.length,
  });

  return { offers, usages, failures };
}

/** Discards the memoised providers. Tests only. */
export function resetMarketplaceProviders(): void {
  cached = null;
}

/**
 * Re-exported for server callers only.
 *
 * This module is `server-only`, so importing it from a Client Component fails
 * the build — correctly, because it reads credentials. Client code that needs
 * the shared contract (the offer shape, the TTL) must import
 * `@/providers/marketplaces/types` directly: that file holds no secrets,
 * touches no environment, and is safe on both sides of the boundary.
 */
export type {
  MarketplaceOffer,
  MarketplaceProvider,
  MarketplaceSearchOptions,
  MarketplaceSearchResult,
  MarketplaceUsage,
} from "./types";

export { DEFAULT_OFFER_LIMIT, OFFER_TTL_MS } from "./types";
