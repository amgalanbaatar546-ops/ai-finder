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
 * Rakuten Ichiba Item Search provider.
 *
 * The second marketplace wired, and the least conditional of the twelve: a free
 * application id, issued immediately, with no affiliate relationship, sales
 * history or business registration behind it. That makes Rakuten the one
 * integration that can be running in an afternoon — and Japan a genuinely
 * useful source market for Mongolia, with short air freight and a large used
 * and specialist catalogue the US sites do not carry.
 *
 * Authentication is the application id itself, sent as a query parameter
 * because that is the only form the API accepts. It is a read-only public
 * search key rather than a secret capable of spending money, but it is still
 * a credential: it arrives through the constructor from `./index.ts`, never
 * from module scope, and it is redacted before anything is logged.
 */

const DEFAULT_BASE_URL = "https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601";
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_ATTEMPTS = 3;
/**
 * Rakuten permits roughly one request per second per application id and answers
 * 429 beyond it. A one-second base means the first backoff already clears that
 * window rather than spending a retry to be refused again.
 */
const DEFAULT_RETRY_BASE_DELAY_MS = 1_000;

/** The API's own ceiling per request. */
const MAX_HITS = 30;

/** Ichiba is a Japanese domestic marketplace: every price is JPY, always. */
const CURRENCY_CODE = "JPY";
const COUNTRY_CODE = "JP";

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

export interface RakutenProviderConfig {
  applicationId: string;
  /** Set when an affiliate id is registered; Rakuten then fills `affiliateUrl`. */
  affiliateId?: string;
  baseUrl?: string;
  timeoutMs?: number;
  maxAttempts?: number;
  /** Exposed so tests do not sit through real backoff. */
  retryBaseDelayMs?: number;
}

// ---------------------------------------------------------------------------
// Wire schema
// ---------------------------------------------------------------------------

/**
 * `formatVersion=2` is requested below, which flattens the response: `Items` is
 * a plain array of items rather than `[{ Item: {...} }]`, and the image fields
 * are arrays of URL strings rather than of `{ imageUrl }` objects. Version 1 is
 * the legacy shape and is not accepted here — supporting both would mean
 * guessing which one arrived.
 */
const itemSchema = z.object({
  itemCode: z.string().nullish(),
  itemName: z.string().nullish(),
  itemUrl: z.string().nullish(),
  affiliateUrl: z.string().nullish(),
  itemPrice: z.number().nullish(),
  shopName: z.string().nullish(),
  mediumImageUrls: z.array(z.string()).nullish(),
  smallImageUrls: z.array(z.string()).nullish(),
  /** 1 = orderable, 0 = not. */
  availability: z.number().nullish(),
  /** 0 = postage included in the price, 1 = charged separately. */
  postageFlag: z.number().nullish(),
  reviewCount: z.number().nullish(),
  reviewAverage: z.number().nullish(),
});

const searchResponseSchema = z.object({
  Items: z.array(itemSchema).nullish(),
  count: z.number().nullish(),
});

/** Rakuten reports failures as a 400 with this body rather than an HTTP shape. */
const errorResponseSchema = z.object({
  error: z.string().nullish(),
  error_description: z.string().nullish(),
});

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export class RakutenMarketplaceProvider implements MarketplaceProvider {
  readonly slug = MarketplaceSlug.RAKUTEN;
  readonly countryCode = COUNTRY_CODE;

  private readonly applicationId: string;
  private readonly affiliateId: string | undefined;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxAttempts: number;
  private readonly retryBaseDelayMs: number;

  constructor(config: RakutenProviderConfig) {
    this.applicationId = config.applicationId;
    this.affiliateId = config.affiliateId;
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxAttempts = Math.max(1, config.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
    this.retryBaseDelayMs = config.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS;
  }

  async search(
    query: string,
    options?: MarketplaceSearchOptions,
  ): Promise<MarketplaceSearchResult> {
    const trimmed = query.trim();
    const startedAt = Date.now();

    if (!trimmed) {
      return {
        offers: [],
        usage: { marketplace: this.slug, latencyMs: 0, requestCount: 0, totalMatches: 0 },
      };
    }

    const url = new URL(this.baseUrl);
    url.searchParams.set("applicationId", this.applicationId);
    url.searchParams.set("format", "json");
    url.searchParams.set("formatVersion", "2");
    url.searchParams.set("keyword", trimmed);
    url.searchParams.set("hits", String(clampHits(options?.limit)));
    // Cheapest first, so the `hits` ceiling selects the cheapest N.
    url.searchParams.set("sort", "+itemPrice");
    if (this.affiliateId) url.searchParams.set("affiliateId", this.affiliateId);

    const { body, requestCount } = await this.get(url, options?.signal);
    const latencyMs = Date.now() - startedAt;

    const parsed = searchResponseSchema.safeParse(body);
    if (!parsed.success) {
      logger.error("marketplace.rakuten.schema_mismatch", { issues: parsed.error.issues });
      throw new ExternalServiceError("rakuten", mn.errors.marketplaceUnavailable, parsed.error);
    }

    const offers = (parsed.data.Items ?? []).flatMap((item) => {
      const offer = this.toOffer(item);
      return offer ? [offer] : [];
    });

    logger.info("marketplace.rakuten.searched", {
      latencyMs,
      requestCount,
      returned: parsed.data.Items?.length ?? 0,
      usable: offers.length,
      totalMatches: parsed.data.count ?? null,
    });

    return {
      offers,
      usage: {
        marketplace: this.slug,
        latencyMs,
        requestCount,
        totalMatches: parsed.data.count ?? null,
      },
    };
  }

  private toOffer(item: z.infer<typeof itemSchema>): MarketplaceOffer | null {
    const title = toText(item.itemName);
    // `affiliateUrl` is an empty string rather than absent when no affiliate id
    // is configured, which `toText` already resolves to null.
    const url = toText(item.affiliateUrl) ?? toText(item.itemUrl);
    // Ichiba quotes whole yen as a JSON integer. Stringified rather than kept
    // numeric so every adapter hands `Decimal` the same type — JPY has no minor
    // unit, so there is nothing to round here, but the next marketplace will.
    const price = toDecimalString(item.itemPrice);

    if (!title || !url || !price) return null;

    // 0 means the price already includes postage; 1 means it is charged on top
    // but unquoted. Anything else is a flag we do not recognise, and treating
    // an unknown value as "shipping included" would understate a landed cost.
    const shippingIncluded = item.postageFlag === 0;

    return {
      marketplace: this.slug,
      externalId: toText(item.itemCode),
      title,
      url,
      thumbnailUrl: toText(item.mediumImageUrls?.[0]) ?? toText(item.smallImageUrls?.[0]) ?? null,
      storeName: toText(item.shopName),
      countryCode: COUNTRY_CODE,
      price,
      currencyCode: CURRENCY_CODE,
      // Rakuten never quotes a postage *amount* in search results — only
      // whether it is included. Null is the honest answer; the freight engine
      // treats an unquoted domestic leg as an estimate rather than a total.
      shippingCost: null,
      shippingIncluded,
      availability:
        item.availability === 1
          ? Availability.IN_STOCK
          : item.availability === 0
            ? Availability.OUT_OF_STOCK
            : Availability.UNKNOWN,
      // Ichiba's search payload carries no condition field. Most of the
      // catalogue is new, but "most" is not a fact about this listing, and a
      // customer paying import duty on a used item labelled NEW is a refund.
      condition: ProductCondition.UNKNOWN,
      // The shop is the seller on Ichiba — it is a marketplace of storefronts,
      // not of individuals — so both columns name the same party rather than
      // one of them being left empty.
      sellerName: toText(item.shopName),
      // Shop-level ratings are a separate API. Item review scores are what this
      // payload has, and they belong in `ratingAverage`.
      sellerRating: null,
      // Rakuten sends 0 for "never reviewed", which is not a zero-star rating.
      ratingAverage: item.reviewAverage ? toRating(item.reviewAverage) : null,
      reviewCount: toCount(item.reviewCount),
      isSponsored: false,
      raw: item,
    };
  }

  private async get(
    url: URL,
    callerSignal?: AbortSignal,
  ): Promise<{ body: unknown; requestCount: number }> {
    let requestCount = 0;
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      requestCount += 1;

      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(new Error("Rakuten request timed out")),
        this.timeoutMs,
      );
      const forwardAbort = () => controller.abort(callerSignal?.reason);
      callerSignal?.addEventListener("abort", forwardAbort, { once: true });

      try {
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.ok) {
          return { body: await response.json(), requestCount };
        }

        const detail = await safeErrorDetail(response);
        lastError = new Error(`Rakuten responded ${response.status}: ${detail}`);

        if (!RETRYABLE_STATUS.has(response.status) || attempt === this.maxAttempts) {
          // The URL is deliberately not logged: the application id is a query
          // parameter, and the logger only redacts by key name, not by URL.
          logger.error("marketplace.rakuten.request_failed", {
            status: response.status,
            attempt,
            detail,
          });
          throw new ExternalServiceError("rakuten", mn.errors.marketplaceUnavailable, lastError);
        }

        logger.warn("marketplace.rakuten.retrying", { status: response.status, attempt });
      } catch (error) {
        if (callerSignal?.aborted) throw error;
        if (error instanceof ExternalServiceError) throw error;

        lastError = error;

        if (attempt === this.maxAttempts) {
          logger.error("marketplace.rakuten.unreachable", { error, attempt });
          throw new ExternalServiceError("rakuten", mn.errors.marketplaceUnavailable, error);
        }

        logger.warn("marketplace.rakuten.retrying", { error, attempt });
      } finally {
        clearTimeout(timer);
        callerSignal?.removeEventListener("abort", forwardAbort);
      }

      await delay(this.retryBaseDelayMs * 2 ** (attempt - 1));
    }

    throw new ExternalServiceError("rakuten", mn.errors.marketplaceUnavailable, lastError);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function clampHits(limit: number | undefined): number {
  if (limit === undefined || !Number.isFinite(limit))
    return Math.min(MAX_HITS, DEFAULT_OFFER_LIMIT);
  return Math.min(MAX_HITS, Math.max(1, Math.floor(limit)));
}

/**
 * Rakuten explains failures in a JSON body (`wrong_parameter`,
 * `too_many_requests`), which is what an operator needs to see. Falls back to
 * raw text when the body is not the documented shape.
 */
async function safeErrorDetail(response: Response): Promise<string> {
  try {
    const text = (await response.text()).slice(0, 500);

    try {
      const parsed = errorResponseSchema.safeParse(JSON.parse(text));
      if (parsed.success && parsed.data.error) {
        return `${parsed.data.error}: ${parsed.data.error_description ?? ""}`.trim();
      }
    } catch {
      // Not JSON — the raw text below is the better diagnostic anyway.
    }

    return text;
  } catch {
    return "<unreadable body>";
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
