import { Availability, MarketplaceSlug, ProductCondition } from "@prisma/client";
import { z } from "zod";

import { mn } from "@/i18n/dictionaries/mn";
import { ExternalServiceError } from "@/lib/errors";
import { logger } from "@/lib/logger";

import {
  DEFAULT_OFFER_LIMIT,
  type MarketplaceOffer,
  type MarketplaceProvider,
  type MarketplaceSearchOptions,
  type MarketplaceSearchResult,
  toCount,
  toDecimalString,
  toRating,
  toText,
} from "./types";

/**
 * eBay Browse API provider.
 *
 * The first marketplace wired, because it is the only one of the twelve whose
 * credentials a new developer can obtain unaided: a free developer account
 * yields production keys without an affiliate relationship, a sales history or
 * a business licence in another country. Amazon's PA-API requires three
 * qualifying sales before it will issue a key — which a service that cannot yet
 * show prices is unlikely to make — so eBay is what breaks that deadlock.
 *
 * Called over REST with `fetch` rather than through an eBay SDK, matching the
 * decision already made for the Gemini provider: the surface we need is two
 * endpoints, and `fetch` runs unchanged on the Edge runtime.
 *
 * Credentials never live at module scope. They arrive through the constructor
 * from `./index.ts`, which is the only file in this directory that reads `env`.
 */

const DEFAULT_BASE_URL = "https://api.ebay.com";
/** eBay's own sandbox. Same shapes, fabricated inventory — useful before keys land. */
export const EBAY_SANDBOX_BASE_URL = "https://api.sandbox.ebay.com";

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_RETRY_BASE_DELAY_MS = 250;
const DEFAULT_MARKETPLACE_ID = "EBAY_US";

/** Browse API's own ceiling per request. */
const MAX_LIMIT = 200;

/** The only scope the Browse API needs, and the only one a client grant issues. */
const OAUTH_SCOPE = "https://api.ebay.com/oauth/api_scope";

/**
 * Refresh this long before the token actually expires. An access token that
 * dies mid-flight costs a wasted round trip and a retry; renewing a minute
 * early costs nothing, since the grant is unlimited and the token lasts 2h.
 */
const TOKEN_REFRESH_MARGIN_MS = 60_000;

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

/**
 * Auctions are excluded, and this is a product decision rather than a technical
 * one. We buy on the customer's behalf: an auction's current bid is not a price
 * anybody can pay, and quoting one as "the cheapest price worldwide" would
 * commit us to a landed cost we cannot actually purchase at. Only listings with
 * a fixed price — Buy It Now — are offers in the sense this product means.
 */
const BUYING_OPTIONS_FILTER = "buyingOptions:{FIXED_PRICE}";

export interface EbayProviderConfig {
  clientId: string;
  clientSecret: string;
  baseUrl?: string;
  /**
   * Which eBay site to search — `EBAY_US`, `EBAY_GB`, `EBAY_DE`… It selects the
   * catalogue *and* the currency offers come back in, so it is configuration
   * rather than a constant: the cheapest source market for a Mongolian customer
   * is not always the US one.
   */
  marketplaceId?: string;
  timeoutMs?: number;
  maxAttempts?: number;
  /** Exposed so tests do not sit through real backoff. */
  retryBaseDelayMs?: number;
}

// ---------------------------------------------------------------------------
// Condition mapping
// ---------------------------------------------------------------------------

/**
 * eBay's numeric condition ids → our `ProductCondition`.
 *
 * Mapped from the id rather than the human-readable `condition` string because
 * the string is localised per marketplace: the same listing reads "New" on
 * EBAY_US and "Neu" on EBAY_DE, so matching on it would silently degrade every
 * non-US site to UNKNOWN.
 *
 * The refurbished grades (2010–2030) collapse into REFURBISHED deliberately —
 * the grade is a condition *within* refurbished, and our enum does not model it.
 * 1750 ("New with defects") maps to OPEN_BOX rather than NEW: it is unused but
 * imperfect, and calling it NEW to a customer paying import duty on it is the
 * kind of small dishonesty that produces a refund request.
 */
const CONDITION_BY_ID: Record<string, ProductCondition> = {
  "1000": ProductCondition.NEW,
  "1500": ProductCondition.OPEN_BOX,
  "1750": ProductCondition.OPEN_BOX,
  "2000": ProductCondition.REFURBISHED,
  "2010": ProductCondition.REFURBISHED,
  "2020": ProductCondition.REFURBISHED,
  "2030": ProductCondition.REFURBISHED,
  "2500": ProductCondition.REFURBISHED,
  "3000": ProductCondition.USED,
  "4000": ProductCondition.USED,
  "5000": ProductCondition.USED,
  "6000": ProductCondition.USED,
  "7000": ProductCondition.USED,
};

// ---------------------------------------------------------------------------
// Wire schemas
// ---------------------------------------------------------------------------

/**
 * Permissive by design. eBay adds fields to this response regularly and a
 * strict schema would turn a harmless addition into an outage; every field we
 * actually read is optional here and normalised below, so a missing one costs
 * that single value rather than the whole offer.
 */
const moneySchema = z
  .object({ value: z.string().nullish(), currency: z.string().nullish() })
  .nullish();

const itemSummarySchema = z.object({
  itemId: z.string().nullish(),
  title: z.string().nullish(),
  itemWebUrl: z.string().nullish(),
  itemAffiliateWebUrl: z.string().nullish(),
  image: z.object({ imageUrl: z.string().nullish() }).nullish(),
  thumbnailImages: z.array(z.object({ imageUrl: z.string().nullish() })).nullish(),
  price: moneySchema,
  conditionId: z.string().nullish(),
  seller: z
    .object({
      username: z.string().nullish(),
      feedbackPercentage: z.string().nullish(),
      feedbackScore: z.number().nullish(),
    })
    .nullish(),
  shippingOptions: z
    .array(
      z.object({
        shippingCost: moneySchema,
        shippingCostType: z.string().nullish(),
      }),
    )
    .nullish(),
  itemLocation: z.object({ country: z.string().nullish() }).nullish(),
});

const searchResponseSchema = z.object({
  total: z.number().nullish(),
  itemSummaries: z.array(itemSummarySchema).nullish(),
  warnings: z.array(z.object({ message: z.string().nullish() })).nullish(),
});

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export class EbayMarketplaceProvider implements MarketplaceProvider {
  readonly slug = MarketplaceSlug.EBAY;
  readonly countryCode: string;

  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly baseUrl: string;
  private readonly marketplaceId: string;
  private readonly timeoutMs: number;
  private readonly maxAttempts: number;
  private readonly retryBaseDelayMs: number;

  /**
   * Memoised application token. Per-instance rather than shared, which on
   * serverless means one grant per cold instance — acceptable, because the
   * client-credentials endpoint is not the rate-limited one and a 2h token
   * amortises over every search that instance serves.
   */
  private token: { value: string; expiresAt: number } | null = null;
  /** De-duplicates concurrent refreshes so a burst of searches mints one token. */
  private tokenRequest: Promise<string> | null = null;

  constructor(config: EbayProviderConfig) {
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.marketplaceId = config.marketplaceId ?? DEFAULT_MARKETPLACE_ID;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxAttempts = Math.max(1, config.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
    this.retryBaseDelayMs = config.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS;
    // Derived from the site being searched, because it is the shipping origin
    // the freight lane is resolved against — an EBAY_DE offer ships from Germany.
    this.countryCode = marketplaceCountry(this.marketplaceId);
  }

  async search(
    query: string,
    options?: MarketplaceSearchOptions,
  ): Promise<MarketplaceSearchResult> {
    const trimmed = query.trim();
    const startedAt = Date.now();

    // An empty phrase is not an error worth a round trip — the vision model
    // simply produced nothing searchable, and eBay would reject it anyway.
    if (!trimmed) {
      return {
        offers: [],
        usage: { marketplace: this.slug, latencyMs: 0, requestCount: 0, totalMatches: 0 },
      };
    }

    const limit = clampLimit(options?.limit);
    const url = new URL("/buy/browse/v1/item_summary/search", this.baseUrl);
    url.searchParams.set("q", trimmed);
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("filter", BUYING_OPTIONS_FILTER);
    // Cheapest first is the whole product. Sorting server-side also means the
    // `limit` above selects the cheapest N rather than an arbitrary N.
    url.searchParams.set("sort", "price");

    const { body, requestCount } = await this.get(url, options?.signal);
    const latencyMs = Date.now() - startedAt;

    const parsed = searchResponseSchema.safeParse(body);
    if (!parsed.success) {
      logger.error("marketplace.ebay.schema_mismatch", { issues: parsed.error.issues });
      throw new ExternalServiceError("ebay", mn.errors.marketplaceUnavailable, parsed.error);
    }

    // A malformed listing drops out; it does not take the comparison with it.
    const offers = (parsed.data.itemSummaries ?? []).flatMap((item) => {
      const offer = this.toOffer(item);
      return offer ? [offer] : [];
    });

    logger.info("marketplace.ebay.searched", {
      marketplaceId: this.marketplaceId,
      latencyMs,
      requestCount,
      returned: parsed.data.itemSummaries?.length ?? 0,
      usable: offers.length,
      totalMatches: parsed.data.total ?? null,
    });

    return {
      offers,
      usage: {
        marketplace: this.slug,
        latencyMs,
        requestCount,
        totalMatches: parsed.data.total ?? null,
      },
    };
  }

  /**
   * One item summary → one offer, or `null` when the listing lacks something
   * without which it cannot be shown: a title, a link, or a price. Those three
   * are the offer; anything else missing is a `null` field.
   */
  private toOffer(item: z.infer<typeof itemSummarySchema>): MarketplaceOffer | null {
    const title = toText(item.title);
    // The affiliate URL is preferred when eBay issues one — same listing, same
    // price, but attributable. It is absent unless a campaign id is configured,
    // so this is not a promise that one exists.
    const url = toText(item.itemAffiliateWebUrl) ?? toText(item.itemWebUrl);
    const price = toDecimalString(item.price?.value);
    const currencyCode = toText(item.price?.currency);

    if (!title || !url || !price || !currencyCode) return null;

    const shipping = firstShipping(item.shippingOptions);

    return {
      marketplace: this.slug,
      externalId: toText(item.itemId),
      title,
      url,
      thumbnailUrl:
        toText(item.image?.imageUrl) ?? toText(item.thumbnailImages?.[0]?.imageUrl) ?? null,
      // eBay has no storefront concept in search results distinct from the
      // seller, so the seller *is* the store here.
      storeName: toText(item.seller?.username),
      countryCode: toText(item.itemLocation?.country) ?? this.countryCode,
      price,
      currencyCode: currencyCode.toUpperCase(),
      shippingCost: shipping.cost,
      shippingIncluded: shipping.included,
      // Browse search only ever returns active, buyable listings — an ended or
      // sold-out item is filtered out server-side. This is a documented
      // property of the endpoint, not an assumption about stock levels.
      availability: Availability.IN_STOCK,
      condition: item.conditionId
        ? (CONDITION_BY_ID[item.conditionId] ?? ProductCondition.UNKNOWN)
        : ProductCondition.UNKNOWN,
      sellerName: toText(item.seller?.username),
      // eBay publishes seller feedback as a percentage; the column is a 0–5
      // rating, so 99.5% becomes 4.98 rather than being stored on two scales.
      sellerRating: toRating(item.seller?.feedbackPercentage, 100),
      // Item-level review scores are not part of the summary payload. Left null
      // rather than borrowed from the seller's score, which measures a different
      // thing entirely.
      ratingAverage: null,
      reviewCount: toCount(item.seller?.feedbackScore),
      // The Browse API does not mark paid placement in search results, so this
      // is a fact about the payload rather than a claim about the listing.
      isSponsored: false,
      raw: item,
    };
  }

  // -------------------------------------------------------------------------
  // Transport
  // -------------------------------------------------------------------------

  private async get(
    url: URL,
    callerSignal?: AbortSignal,
  ): Promise<{ body: unknown; requestCount: number }> {
    let requestCount = 0;
    let lastError: unknown;
    /** One forced re-mint, for the case where a cached token was revoked early. */
    let tokenRetried = false;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      const token = await this.accessToken();
      requestCount += 1;

      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(new Error("eBay request timed out")),
        this.timeoutMs,
      );
      const forwardAbort = () => controller.abort(callerSignal?.reason);
      callerSignal?.addEventListener("abort", forwardAbort, { once: true });

      try {
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
            "X-EBAY-C-MARKETPLACE-ID": this.marketplaceId,
            Accept: "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.ok) {
          return { body: await response.json(), requestCount };
        }

        // A 401 against a token we believed was valid means it was revoked or
        // the clock drifted. Discard it and try once more before treating this
        // as a real failure — the second 401 is a credentials problem.
        if (response.status === 401 && !tokenRetried) {
          tokenRetried = true;
          this.token = null;
          logger.warn("marketplace.ebay.token_rejected", { attempt });
          continue;
        }

        const detail = await safeText(response);
        lastError = new Error(`eBay responded ${response.status}: ${detail}`);

        if (!RETRYABLE_STATUS.has(response.status) || attempt === this.maxAttempts) {
          logger.error("marketplace.ebay.request_failed", {
            status: response.status,
            attempt,
            detail,
          });
          throw new ExternalServiceError("ebay", mn.errors.marketplaceUnavailable, lastError);
        }

        logger.warn("marketplace.ebay.retrying", { status: response.status, attempt });
      } catch (error) {
        if (callerSignal?.aborted) throw error;
        if (error instanceof ExternalServiceError) throw error;

        lastError = error;

        if (attempt === this.maxAttempts) {
          logger.error("marketplace.ebay.unreachable", { error, attempt });
          throw new ExternalServiceError("ebay", mn.errors.marketplaceUnavailable, error);
        }

        logger.warn("marketplace.ebay.retrying", { error, attempt });
      } finally {
        clearTimeout(timer);
        callerSignal?.removeEventListener("abort", forwardAbort);
      }

      await delay(this.retryBaseDelayMs * 2 ** (attempt - 1));
    }

    throw new ExternalServiceError("ebay", mn.errors.marketplaceUnavailable, lastError);
  }

  private async accessToken(): Promise<string> {
    const cached = this.token;
    if (cached && cached.expiresAt - TOKEN_REFRESH_MARGIN_MS > Date.now()) {
      return cached.value;
    }

    // Concurrent searches share one in-flight grant rather than racing to mint
    // three tokens and invalidating each other's.
    this.tokenRequest ??= this.mintToken().finally(() => {
      this.tokenRequest = null;
    });

    return this.tokenRequest;
  }

  /**
   * Deliberately **not** cancellable by the caller. The grant is shared between
   * every search in flight, so honouring one caller's `AbortSignal` here would
   * abort the token the others are waiting on — a cancelled search taking two
   * live ones down with it. Its own timeout still bounds the request.
   */
  private async mintToken(): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(new Error("eBay token request timed out")),
      this.timeoutMs,
    );

    try {
      const response = await fetch(`${this.baseUrl}/identity/v1/oauth2/token`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${base64(`${this.clientId}:${this.clientSecret}`)}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ grant_type: "client_credentials", scope: OAUTH_SCOPE }),
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        const detail = await safeText(response);
        // Named explicitly because this is the one failure an operator can fix:
        // wrong keys, or sandbox keys pointed at production. The customer still
        // sees only that the service is unavailable.
        logger.error("marketplace.ebay.token_failed", { status: response.status, detail });
        throw new ExternalServiceError(
          "ebay",
          mn.errors.marketplaceUnavailable,
          new Error(`eBay token endpoint responded ${response.status}: ${detail}`),
        );
      }

      const parsed = tokenResponseSchema.safeParse(await response.json());
      if (!parsed.success) {
        logger.error("marketplace.ebay.token_malformed", { issues: parsed.error.issues });
        throw new ExternalServiceError("ebay", mn.errors.marketplaceUnavailable, parsed.error);
      }

      this.token = {
        value: parsed.data.access_token,
        expiresAt: Date.now() + parsed.data.expires_in * 1000,
      };

      return parsed.data.access_token;
    } catch (error) {
      if (error instanceof ExternalServiceError) throw error;
      logger.error("marketplace.ebay.token_unreachable", { error });
      throw new ExternalServiceError("ebay", mn.errors.marketplaceUnavailable, error);
    } finally {
      clearTimeout(timer);
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * The cheapest shipping option eBay quoted, and whether it is genuinely free.
 *
 * `"0.00"` from eBay means free delivery — it is a quoted cost, not a missing
 * one — so it sets `shippingIncluded`. An absent `shippingOptions` array means
 * the seller did not publish a rate, which stays `null`: the landed-cost engine
 * must be able to tell "free" from "unknown", because only one of them can be
 * quoted to a customer as a total.
 */
function firstShipping(options: z.infer<typeof itemSummarySchema>["shippingOptions"]): {
  cost: string | null;
  included: boolean;
} {
  const first = options?.[0];
  const cost = toDecimalString(first?.shippingCost?.value);

  if (cost === null) return { cost: null, included: false };

  // Tested as text rather than `Number(cost) === 0`, so money never passes
  // through a float even for a comparison the result of which is a boolean.
  return { cost, included: /^0(\.0+)?$/.test(cost) };
}

/**
 * Shipping origin for an eBay site id. Only the sites we would actually source
 * from are listed; anything else falls back to US rather than guessing a lane
 * the shipping tariff has no row for.
 */
function marketplaceCountry(marketplaceId: string): string {
  const suffix = marketplaceId.split("_")[1];
  const known = new Set(["US", "GB", "DE", "SG"]);
  return suffix && known.has(suffix) ? suffix : "US";
}

function clampLimit(limit: number | undefined): number {
  if (limit === undefined || !Number.isFinite(limit)) return DEFAULT_OFFER_LIMIT;
  return Math.min(MAX_LIMIT, Math.max(1, Math.floor(limit)));
}

/**
 * `btoa` rather than `Buffer` — the latter does not exist on the Edge runtime,
 * and this provider is deliberately runtime-agnostic. eBay credentials are
 * ASCII, which is the input `btoa` is defined for.
 */
function base64(value: string): string {
  return btoa(value);
}

async function safeText(response: Response): Promise<string> {
  try {
    return (await response.text()).slice(0, 500);
  } catch {
    return "<unreadable body>";
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
