import { Availability, MarketplaceSlug, ProductCondition } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExternalServiceError } from "@/lib/errors";

import { EbayMarketplaceProvider } from "./ebay.provider";

/**
 * The adapter is where a marketplace's opinion about a listing becomes a number
 * we will quote a customer and then spend real money against. These tests pin
 * both halves of that boundary: what we ask eBay for — auctions excluded,
 * cheapest first — and how we interpret what comes back, including the failures,
 * since a revoked token and an outage must not be handled the same way.
 *
 * `fetch` is mocked rather than recorded. A fixture from a live search would pin
 * one day's inventory; what needs pinning is our handling of each response
 * *shape* eBay documents.
 */

function tokenResponse(expiresIn = 7200) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ access_token: "test-token", expires_in: expiresIn }),
  } as unknown as Response;
}

function searchResponse(items: unknown[], total = items.length) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ total, itemSummaries: items }),
  } as unknown as Response;
}

function errorResponse(status: number, body = "{}") {
  return { ok: false, status, text: async () => body } as unknown as Response;
}

const ITEM = {
  itemId: "v1|123456789|0",
  title: "Nike Air Force 1 '07 White",
  itemWebUrl: "https://www.ebay.com/itm/123456789",
  image: { imageUrl: "https://i.ebayimg.com/images/g/abc/s-l1600.jpg" },
  price: { value: "129.99", currency: "USD" },
  conditionId: "1000",
  seller: { username: "sneaker_shop", feedbackPercentage: "99.5", feedbackScore: 4820 },
  shippingOptions: [{ shippingCost: { value: "0.00", currency: "USD" } }],
  itemLocation: { country: "US" },
};

function provider() {
  return new EbayMarketplaceProvider({
    clientId: "client-id",
    clientSecret: "client-secret",
    retryBaseDelayMs: 0,
  });
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("EbayMarketplaceProvider", () => {
  describe("request construction", () => {
    it("mints an application token before searching and sends it as a bearer", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(searchResponse([ITEM]));

      await provider().search("nike air force 1");

      const [tokenUrl, tokenInit] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(tokenUrl).toContain("/identity/v1/oauth2/token");
      expect(tokenInit.method).toBe("POST");
      // Basic auth over the id:secret pair is the client-credentials grant.
      expect((tokenInit.headers as Record<string, string>).Authorization).toBe(
        `Basic ${btoa("client-id:client-secret")}`,
      );

      const [, searchInit] = fetchMock.mock.calls[1] as [URL, RequestInit];
      const headers = searchInit.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer test-token");
      expect(headers["X-EBAY-C-MARKETPLACE-ID"]).toBe("EBAY_US");
    });

    it("excludes auctions and asks for the cheapest first", async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(searchResponse([]));

      await provider().search("nike air force 1", { limit: 5 });

      const [url] = fetchMock.mock.calls[1] as [URL];
      expect(url.searchParams.get("q")).toBe("nike air force 1");
      expect(url.searchParams.get("limit")).toBe("5");
      expect(url.searchParams.get("sort")).toBe("price");
      // An auction's current bid is not a price anyone can pay, and we buy on
      // the customer's behalf — quoting one would commit us to a purchase we
      // cannot make.
      expect(url.searchParams.get("filter")).toBe("buyingOptions:{FIXED_PRICE}");
    });

    it("reuses a live token across searches rather than re-minting", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(searchResponse([ITEM]))
        .mockResolvedValueOnce(searchResponse([ITEM]));

      const ebay = provider();
      await ebay.search("first");
      await ebay.search("second");

      const tokenCalls = fetchMock.mock.calls.filter(([input]) =>
        String(input).includes("/oauth2/token"),
      );
      expect(tokenCalls).toHaveLength(1);
    });

    it("mints one shared token when searches run concurrently", async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse()).mockResolvedValue(searchResponse([ITEM]));

      const ebay = provider();
      await Promise.all([ebay.search("a"), ebay.search("b"), ebay.search("c")]);

      const tokenCalls = fetchMock.mock.calls.filter(([input]) =>
        String(input).includes("/oauth2/token"),
      );
      expect(tokenCalls).toHaveLength(1);
    });

    it("does not call eBay at all for a blank query", async () => {
      const result = await provider().search("   ");

      expect(fetchMock).not.toHaveBeenCalled();
      expect(result.offers).toEqual([]);
      expect(result.usage.requestCount).toBe(0);
    });
  });

  describe("offer mapping", () => {
    it("maps a listing without touching the price", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(searchResponse([ITEM]));

      const { offers, usage } = await provider().search("nike");
      const offer = offers[0];

      expect(offers).toHaveLength(1);
      // The exact decimal text eBay sent, never parsed through a float.
      expect(offer?.price).toBe("129.99");
      expect(offer?.currencyCode).toBe("USD");
      expect(offer?.marketplace).toBe(MarketplaceSlug.EBAY);
      expect(offer?.externalId).toBe("v1|123456789|0");
      expect(offer?.url).toBe("https://www.ebay.com/itm/123456789");
      expect(offer?.countryCode).toBe("US");
      expect(offer?.condition).toBe(ProductCondition.NEW);
      expect(offer?.availability).toBe(Availability.IN_STOCK);
      // 99.5% feedback expressed on the 0–5 scale the column stores. The exact
      // quotient is 4.975, a half-way case that binary floating point resolves
      // downwards — immaterial for a rating, and deliberately not corrected,
      // because `Decimal` is reserved for the values a customer is billed for.
      expect(offer?.sellerRating).toBe(4.97);
      expect(offer?.reviewCount).toBe(4820);
      expect(offer?.raw).toEqual(ITEM);
      expect(usage.totalMatches).toBe(1);
    });

    it("treats a quoted 0.00 as free shipping and an absent option as unknown", async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(
        searchResponse([
          ITEM,
          { ...ITEM, itemId: "b", shippingOptions: undefined },
          {
            ...ITEM,
            itemId: "c",
            shippingOptions: [{ shippingCost: { value: "14.50", currency: "USD" } }],
          },
        ]),
      );

      const { offers } = await provider().search("nike");

      expect(offers[0]).toMatchObject({ shippingCost: "0.00", shippingIncluded: true });
      // Unquoted is not free — the landed-cost engine must be able to tell them
      // apart, because only one of the two can be quoted as a total.
      expect(offers[1]).toMatchObject({ shippingCost: null, shippingIncluded: false });
      expect(offers[2]).toMatchObject({ shippingCost: "14.50", shippingIncluded: false });
    });

    it("maps eBay condition ids rather than their localised labels", async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(
        searchResponse([
          { ...ITEM, itemId: "a", conditionId: "1500" },
          { ...ITEM, itemId: "b", conditionId: "2000" },
          { ...ITEM, itemId: "c", conditionId: "3000" },
          { ...ITEM, itemId: "d", conditionId: "9999" },
          { ...ITEM, itemId: "e", conditionId: undefined },
        ]),
      );

      const conditions = (await provider().search("nike")).offers.map((offer) => offer.condition);

      expect(conditions).toEqual([
        ProductCondition.OPEN_BOX,
        ProductCondition.REFURBISHED,
        ProductCondition.USED,
        ProductCondition.UNKNOWN,
        ProductCondition.UNKNOWN,
      ]);
    });

    it("prefers the affiliate URL when eBay issues one", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(
          searchResponse([{ ...ITEM, itemAffiliateWebUrl: "https://ebay.us/aff123" }]),
        );

      expect((await provider().search("nike")).offers[0]?.url).toBe("https://ebay.us/aff123");
    });

    it("drops a listing missing a title, a link or a price without failing the search", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(
          searchResponse([
            ITEM,
            { ...ITEM, itemId: "no-title", title: "  " },
            { ...ITEM, itemId: "no-url", itemWebUrl: null },
            { ...ITEM, itemId: "no-price", price: { value: "Free", currency: "USD" } },
            { ...ITEM, itemId: "no-currency", price: { value: "10.00" } },
          ]),
        );

      const { offers } = await provider().search("nike");

      // One good listing survives; four unusable ones are dropped rather than
      // stored with a fabricated field.
      expect(offers).toHaveLength(1);
      expect(offers[0]?.externalId).toBe("v1|123456789|0");
    });
  });

  describe("failure handling", () => {
    it("re-mints the token once when a cached one is rejected", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(errorResponse(401, "token expired"))
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(searchResponse([ITEM]));

      const { offers } = await provider().search("nike");

      expect(offers).toHaveLength(1);
      const tokenCalls = fetchMock.mock.calls.filter(([input]) =>
        String(input).includes("/oauth2/token"),
      );
      expect(tokenCalls).toHaveLength(2);
    });

    it("retries a rate limit and succeeds", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(errorResponse(429))
        .mockResolvedValueOnce(searchResponse([ITEM]));

      const { offers, usage } = await provider().search("nike");

      expect(offers).toHaveLength(1);
      // Both search attempts are counted — the request budget is what the rate
      // limit is spent against, not the successful half of it.
      expect(usage.requestCount).toBe(2);
    });

    it("gives up on a non-retryable status", async () => {
      fetchMock
        .mockResolvedValueOnce(tokenResponse())
        .mockResolvedValueOnce(errorResponse(400, "invalid filter"));

      await expect(provider().search("nike")).rejects.toBeInstanceOf(ExternalServiceError);
    });

    it("reports a failed token grant as an upstream failure, not a crash", async () => {
      fetchMock.mockResolvedValueOnce(errorResponse(401, "invalid_client"));

      await expect(provider().search("nike")).rejects.toBeInstanceOf(ExternalServiceError);
    });

    it("does not retry once the caller has cancelled", async () => {
      const controller = new AbortController();
      fetchMock.mockResolvedValueOnce(tokenResponse()).mockImplementationOnce(() => {
        controller.abort();
        return Promise.reject(new Error("aborted"));
      });

      await expect(provider().search("nike", { signal: controller.signal })).rejects.toThrow(
        "aborted",
      );
      // Token + one search. The work the search belonged to is already gone.
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });
});
