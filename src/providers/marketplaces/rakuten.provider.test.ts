import { Availability, MarketplaceSlug, ProductCondition } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExternalServiceError } from "@/lib/errors";

import { RakutenMarketplaceProvider } from "./rakuten.provider";

/**
 * Rakuten's payload differs from eBay's in exactly the ways that matter to a
 * landed cost: prices are integer yen, postage is a flag rather than an amount,
 * and "never reviewed" is reported as a rating of zero. These tests pin those
 * three, because each one turns into a wrong number for a customer if read
 * literally.
 */

function searchResponse(items: unknown[], count = items.length) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ Items: items, count }),
  } as unknown as Response;
}

function errorResponse(status: number, body = "{}") {
  return { ok: false, status, text: async () => body } as unknown as Response;
}

const ITEM = {
  itemCode: "sneakershop:10000123",
  itemName: "ナイキ エアフォース1 '07 ホワイト",
  itemUrl: "https://item.rakuten.co.jp/sneakershop/10000123/",
  affiliateUrl: "",
  itemPrice: 12800,
  shopName: "スニーカーショップ",
  mediumImageUrls: ["https://thumbnail.image.rakuten.co.jp/@0_mall/abc/128x128.jpg"],
  smallImageUrls: ["https://thumbnail.image.rakuten.co.jp/@0_mall/abc/64x64.jpg"],
  availability: 1,
  postageFlag: 0,
  reviewCount: 42,
  reviewAverage: 4.5,
};

function provider(applicationId = "app-id") {
  return new RakutenMarketplaceProvider({ applicationId, retryBaseDelayMs: 0 });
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

describe("RakutenMarketplaceProvider", () => {
  describe("request construction", () => {
    it("requests the flattened response shape, cheapest first", async () => {
      fetchMock.mockResolvedValueOnce(searchResponse([]));

      await provider().search("nike air force 1", { limit: 12 });

      const [url] = fetchMock.mock.calls[0] as [URL];
      expect(url.searchParams.get("applicationId")).toBe("app-id");
      expect(url.searchParams.get("keyword")).toBe("nike air force 1");
      expect(url.searchParams.get("hits")).toBe("12");
      expect(url.searchParams.get("sort")).toBe("+itemPrice");
      // Version 2 flattens `Items` and turns the image fields into URL strings.
      // The mapper reads that shape only, so it is not optional.
      expect(url.searchParams.get("formatVersion")).toBe("2");
    });

    it("clamps a request above the API's own 30-item ceiling", async () => {
      fetchMock.mockResolvedValueOnce(searchResponse([]));

      await provider().search("nike", { limit: 500 });

      const [url] = fetchMock.mock.calls[0] as [URL];
      expect(url.searchParams.get("hits")).toBe("30");
    });

    it("sends an affiliate id only when one is configured", async () => {
      fetchMock.mockResolvedValue(searchResponse([]));

      await provider().search("nike");
      const [plain] = fetchMock.mock.calls[0] as [URL];
      expect(plain.searchParams.has("affiliateId")).toBe(false);

      await new RakutenMarketplaceProvider({
        applicationId: "app-id",
        affiliateId: "aff-id",
      }).search("nike");
      const [affiliated] = fetchMock.mock.calls[1] as [URL];
      expect(affiliated.searchParams.get("affiliateId")).toBe("aff-id");
    });

    it("does not call Rakuten at all for a blank query", async () => {
      const result = await provider().search("  ");

      expect(fetchMock).not.toHaveBeenCalled();
      expect(result.offers).toEqual([]);
    });
  });

  describe("offer mapping", () => {
    it("maps an item and stringifies the integer yen price", async () => {
      fetchMock.mockResolvedValueOnce(searchResponse([ITEM]));

      const { offers, usage } = await provider().search("nike");
      const offer = offers[0];

      expect(offers).toHaveLength(1);
      // JPY has no minor unit, but every adapter hands `Decimal` a string so the
      // ingest path never has to know which marketplace it came from.
      expect(offer?.price).toBe("12800");
      expect(offer?.currencyCode).toBe("JPY");
      expect(offer?.marketplace).toBe(MarketplaceSlug.RAKUTEN);
      expect(offer?.countryCode).toBe("JP");
      expect(offer?.externalId).toBe("sneakershop:10000123");
      expect(offer?.storeName).toBe("スニーカーショップ");
      expect(offer?.availability).toBe(Availability.IN_STOCK);
      expect(offer?.ratingAverage).toBe(4.5);
      expect(offer?.reviewCount).toBe(42);
      expect(usage.totalMatches).toBe(1);
    });

    it("leaves the condition unknown rather than assuming new", async () => {
      fetchMock.mockResolvedValueOnce(searchResponse([ITEM]));

      // Ichiba's payload carries no condition field. Most of the catalogue is
      // new, but "most" is not a fact about this listing.
      expect((await provider().search("nike")).offers[0]?.condition).toBe(ProductCondition.UNKNOWN);
    });

    it("reads postageFlag as included / not included / unrecognised", async () => {
      fetchMock.mockResolvedValueOnce(
        searchResponse([
          ITEM,
          { ...ITEM, itemCode: "b", postageFlag: 1 },
          { ...ITEM, itemCode: "c", postageFlag: undefined },
        ]),
      );

      const offers = (await provider().search("nike")).offers;

      expect(offers[0]?.shippingIncluded).toBe(true);
      expect(offers[1]?.shippingIncluded).toBe(false);
      // An unrecognised flag must not be read as "free" — that would understate
      // the landed cost by the whole domestic leg.
      expect(offers[2]?.shippingIncluded).toBe(false);
      // Rakuten never quotes a postage amount in search results.
      expect(offers.every((offer) => offer.shippingCost === null)).toBe(true);
    });

    it("treats a zero review average as unrated, not as zero stars", async () => {
      fetchMock.mockResolvedValueOnce(
        searchResponse([{ ...ITEM, reviewAverage: 0, reviewCount: 0 }]),
      );

      const offer = (await provider().search("nike")).offers[0];

      expect(offer?.ratingAverage).toBeNull();
      expect(offer?.reviewCount).toBe(0);
    });

    it("maps availability, defaulting to unknown for an unexpected value", async () => {
      fetchMock.mockResolvedValueOnce(
        searchResponse([
          { ...ITEM, itemCode: "a", availability: 0 },
          { ...ITEM, itemCode: "b", availability: undefined },
        ]),
      );

      const offers = (await provider().search("nike")).offers;

      expect(offers[0]?.availability).toBe(Availability.OUT_OF_STOCK);
      expect(offers[1]?.availability).toBe(Availability.UNKNOWN);
    });

    it("drops an item missing a name, a link or a price", async () => {
      fetchMock.mockResolvedValueOnce(
        searchResponse([
          ITEM,
          { ...ITEM, itemCode: "no-name", itemName: "" },
          { ...ITEM, itemCode: "no-url", itemUrl: null, affiliateUrl: "" },
          { ...ITEM, itemCode: "no-price", itemPrice: null },
        ]),
      );

      expect((await provider().search("nike")).offers).toHaveLength(1);
    });
  });

  describe("failure handling", () => {
    it("retries a rate limit and succeeds", async () => {
      fetchMock
        .mockResolvedValueOnce(errorResponse(429, JSON.stringify({ error: "too_many_requests" })))
        .mockResolvedValueOnce(searchResponse([ITEM]));

      const { offers, usage } = await provider().search("nike");

      expect(offers).toHaveLength(1);
      expect(usage.requestCount).toBe(2);
    });

    it("gives up on a rejected parameter rather than retrying it", async () => {
      fetchMock.mockResolvedValueOnce(
        errorResponse(400, JSON.stringify({ error: "wrong_parameter" })),
      );

      await expect(provider().search("nike")).rejects.toBeInstanceOf(ExternalServiceError);
      // A 400 will be a 400 again; retrying it only spends the rate limit.
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("reports a malformed body as an upstream failure", async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ Items: "not-an-array" }),
      } as unknown as Response);

      await expect(provider().search("nike")).rejects.toBeInstanceOf(ExternalServiceError);
    });
  });
});
