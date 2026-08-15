import { MarketplaceSlug } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { MARKETPLACES, marketplaceSearchLinks } from "./marketplaces";

/**
 * These links are the whole of the price feature until the Phase 3 adapters
 * land, and a broken one is invisible in review — it renders perfectly and only
 * fails once a customer clicks it. So the shape of every generated URL is
 * asserted here rather than trusted.
 */
describe("marketplaceSearchLinks", () => {
  const QUERY = "Apple iPhone 17 Pro";

  it("builds an absolute https URL for every marketplace that has a template", () => {
    const links = marketplaceSearchLinks(QUERY);
    const withTemplate = MARKETPLACES.filter((market) => market.searchUrlTemplate !== null);

    expect(links).toHaveLength(withTemplate.length);

    for (const link of links) {
      const url = new URL(link.url);
      expect(url.protocol).toBe("https:");
      expect(link.url).not.toContain("{query}");
    }
  });

  it("percent-encodes the query rather than pasting it in raw", () => {
    const [link] = marketplaceSearchLinks("Nike Air Force 1 & Co");

    // A raw space or ampersand would truncate the term at the first separator
    // on every site that takes it as a query parameter.
    expect(link?.url).toContain("Nike%20Air%20Force%201%20%26%20Co");
    expect(link?.url).not.toContain("Nike Air");
  });

  it("round-trips the query so each site actually receives it", () => {
    const links = marketplaceSearchLinks(QUERY);
    const encoded = encodeURIComponent(QUERY);

    for (const link of links) {
      expect(decodeURIComponent(link.url)).toContain(QUERY);
      expect(link.url).toContain(encoded);
    }
  });

  it("covers the marketplaces that publish no API at all", () => {
    // The reason this feature exists: Taobao and Temu will never return live
    // prices to us, so a link is the ceiling and it must not be missing.
    const slugs = marketplaceSearchLinks(QUERY).map((link) => link.slug);

    expect(slugs).toContain(MarketplaceSlug.TAOBAO);
    expect(slugs).toContain(MarketplaceSlug.TEMU);
    expect(slugs).toContain(MarketplaceSlug.AMAZON);
  });

  it("omits marketplaces with no public search page", () => {
    const slugs = marketplaceSearchLinks(QUERY).map((link) => link.slug);

    // Mongolian retailers are staff-curated; there is no site to link to.
    expect(slugs).not.toContain(MarketplaceSlug.MONGOLIAN_LOCAL);
  });

  it("returns nothing for a blank query instead of a bare search page", () => {
    expect(marketplaceSearchLinks("")).toEqual([]);
    expect(marketplaceSearchLinks("   ")).toEqual([]);
  });
});
