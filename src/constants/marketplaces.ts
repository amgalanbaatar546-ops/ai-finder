import { AdapterStatus, MarketplaceSlug } from "@prisma/client";

/**
 * Marketplace registry — presentation metadata.
 *
 * The database `Marketplace` table is the runtime source of truth (it carries
 * enablement, trust score and handling times, all editable by an admin). This
 * file holds only what the UI needs before a database round trip: display name,
 * country and — critically — integration status.
 *
 * `adapterStatus` is not decoration. Most of these marketplaces publish no
 * public product-search API: Amazon's Product Advertising API requires an
 * affiliate account with qualifying sales, Taobao and 1688 restrict their open
 * platforms to registered Chinese businesses, and Temu has no public API at
 * all. Stating that honestly in the type system is what stops a future engineer
 * from assuming an adapter exists, and stops the UI from promising live prices
 * it cannot deliver.
 *
 * `IMPLEMENTED` means a class exists in `src/providers/marketplaces/` — eBay
 * and Rakuten today. It does **not** mean that marketplace is answering: an
 * implemented adapter still returns nothing until an operator supplies its
 * credentials, which `features.marketplace*` in `src/lib/env.ts` reports
 * separately. The two facts are deliberately distinct, because "we never built
 * it" and "you have not configured it" call for different fixes.
 */
export interface MarketplaceMeta {
  slug: MarketplaceSlug;
  name: string;
  /** ISO 3166-1 alpha-2 of the marketplace's primary source market. */
  countryCode: string;
  flag: string;
  /** Whether a public, officially documented product-search API exists. */
  hasOfficialApi: boolean;
  adapterStatus: AdapterStatus;
  /** Why the integration is in the state it is. Shown in the admin panel. */
  integrationNote: string;
  /**
   * The marketplace's own public search page, with `{query}` standing in for the
   * percent-encoded search term.
   *
   * This is not an API and does not pretend to be one. It carries the customer
   * to the site's own results for the phrase the vision model produced, which
   * is the honest thing an unwired integration can still do — and it works for
   * Taobao and Temu, which publish no API at all and never will for us.
   *
   * `null` where there is no public search page worth linking to. It is a plain
   * template rather than a function because this object is read in Client
   * Components, and a function would not survive the server/client boundary.
   */
  searchUrlTemplate: string | null;
}

export const MARKETPLACES: readonly MarketplaceMeta[] = [
  {
    slug: MarketplaceSlug.AMAZON,
    name: "Amazon",
    countryCode: "US",
    flag: "🇺🇸",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote:
      "Product Advertising API v5 requires an approved Associates account with qualifying sales.",
    searchUrlTemplate: "https://www.amazon.com/s?k={query}",
  },
  {
    slug: MarketplaceSlug.EBAY,
    name: "eBay",
    countryCode: "US",
    flag: "🇺🇸",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.IMPLEMENTED,
    integrationNote:
      "Browse API adapter implemented. Returns live prices once EBAY_CLIENT_ID and EBAY_CLIENT_SECRET are set; a free developer account issues both.",
    searchUrlTemplate: "https://www.ebay.com/sch/i.html?_nkw={query}",
  },
  {
    slug: MarketplaceSlug.ALIEXPRESS,
    name: "AliExpress",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Open Platform affiliate API; approval required per region.",
    // The `/w/wholesale-<terms>.html` form expects hyphen-separated words and
    // handles a percent-encoded phrase poorly; this one takes the term as a
    // parameter and does not care how it is spelled.
    searchUrlTemplate: "https://www.aliexpress.com/wholesale?SearchText={query}",
  },
  {
    slug: MarketplaceSlug.ALIBABA,
    name: "Alibaba",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "No public search API. Requires a supplier-side partnership.",
    searchUrlTemplate: "https://www.alibaba.com/trade/search?SearchText={query}",
  },
  {
    slug: MarketplaceSlug.ALIBABA_1688,
    name: "1688",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Open platform restricted to registered Chinese business entities.",
    searchUrlTemplate: "https://s.1688.com/selloffer/offer_search.htm?keywords={query}",
  },
  {
    slug: MarketplaceSlug.TAOBAO,
    name: "Taobao",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Taobao Open Platform requires a Chinese business licence.",
    searchUrlTemplate: "https://s.taobao.com/search?q={query}",
  },
  {
    slug: MarketplaceSlug.TEMU,
    name: "Temu",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "No public API. Partner or affiliate feed required.",
    searchUrlTemplate: "https://www.temu.com/search_result.html?search_key={query}",
  },
  {
    slug: MarketplaceSlug.JD,
    name: "JD.com",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "JD Union affiliate programme; approval required.",
    searchUrlTemplate: "https://search.jd.com/Search?keyword={query}",
  },
  {
    slug: MarketplaceSlug.RAKUTEN,
    name: "Rakuten",
    countryCode: "JP",
    flag: "🇯🇵",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.IMPLEMENTED,
    integrationNote:
      "Ichiba Item Search adapter implemented. Returns live prices once RAKUTEN_APPLICATION_ID is set; the app id is free and issued immediately.",
    searchUrlTemplate: "https://search.rakuten.co.jp/search/mall/{query}/",
  },
  {
    slug: MarketplaceSlug.SHOPEE,
    name: "Shopee",
    countryCode: "SG",
    flag: "🇸🇬",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Open Platform is seller-facing, not search-facing.",
    searchUrlTemplate: "https://shopee.sg/search?keyword={query}",
  },
  {
    slug: MarketplaceSlug.WALMART,
    name: "Walmart",
    countryCode: "US",
    flag: "🇺🇸",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Affiliate API available to approved partners.",
    searchUrlTemplate: "https://www.walmart.com/search?q={query}",
  },
  {
    slug: MarketplaceSlug.MONGOLIAN_LOCAL,
    name: "Local stores",
    countryCode: "MN",
    flag: "🇲🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote:
      "Mongolian retailers have no APIs; comparison is staff-curated so customers can see when buying locally is cheaper.",
    searchUrlTemplate: null,
  },
] as const;

/** One marketplace's own search page, resolved for a specific query. */
export interface MarketplaceSearchLink {
  slug: MarketplaceSlug;
  name: string;
  flag: string;
  countryCode: string;
  url: string;
  /**
   * Whether this marketplace could ever return live prices into the comparison,
   * or whether a link is the most it will ever offer. Drives the UI's grouping,
   * so a customer is not left wondering why some rows will gain prices later and
   * others never will.
   */
  hasOfficialApi: boolean;
}

/**
 * Turns one search phrase into a link to each marketplace's own results.
 *
 * This is the honest half of price comparison, and all of it that works without
 * credentials. It does **not** return prices and must never be presented as if
 * it does: nothing here contacts a marketplace, so nothing here knows what
 * anything costs. What it does is take the phrase the vision model wrote — a
 * marketplace-shaped product title, in the Latin script the item is actually
 * sold under — and put it in front of the customer on every site we would buy
 * from, in one click each.
 *
 * When the Phase 3 adapters land, the sites with `hasOfficialApi` gain real
 * prices above these links. The rest keep the link, because for Taobao and Temu
 * a link is genuinely the ceiling.
 */
export function marketplaceSearchLinks(query: string): MarketplaceSearchLink[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const encoded = encodeURIComponent(trimmed);

  return MARKETPLACES.flatMap((market) =>
    market.searchUrlTemplate === null
      ? []
      : [
          {
            slug: market.slug,
            name: market.name,
            flag: market.flag,
            countryCode: market.countryCode,
            url: market.searchUrlTemplate.replace("{query}", encoded),
            hasOfficialApi: market.hasOfficialApi,
          },
        ],
  );
}

/** Source markets we buy from, for the shipping estimator's country list. */
export const SOURCE_COUNTRIES = [
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "CN", name: "China", flag: "🇨🇳" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "KR", name: "South Korea", flag: "🇰🇷" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
] as const;

export const DESTINATION_COUNTRY = { code: "MN", name: "Mongolia", flag: "🇲🇳" } as const;
