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
 * it cannot deliver. Phase 3 implements the adapters that are genuinely
 * available and leaves the rest explicitly pending.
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
  },
  {
    slug: MarketplaceSlug.EBAY,
    name: "eBay",
    countryCode: "US",
    flag: "🇺🇸",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Browse API is publicly documented; requires a developer application key.",
  },
  {
    slug: MarketplaceSlug.ALIEXPRESS,
    name: "AliExpress",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Open Platform affiliate API; approval required per region.",
  },
  {
    slug: MarketplaceSlug.ALIBABA,
    name: "Alibaba",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "No public search API. Requires a supplier-side partnership.",
  },
  {
    slug: MarketplaceSlug.ALIBABA_1688,
    name: "1688",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Open platform restricted to registered Chinese business entities.",
  },
  {
    slug: MarketplaceSlug.TAOBAO,
    name: "Taobao",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Taobao Open Platform requires a Chinese business licence.",
  },
  {
    slug: MarketplaceSlug.TEMU,
    name: "Temu",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "No public API. Partner or affiliate feed required.",
  },
  {
    slug: MarketplaceSlug.JD,
    name: "JD.com",
    countryCode: "CN",
    flag: "🇨🇳",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "JD Union affiliate programme; approval required.",
  },
  {
    slug: MarketplaceSlug.RAKUTEN,
    name: "Rakuten",
    countryCode: "JP",
    flag: "🇯🇵",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Rakuten Ichiba Item Search API is publicly available with a free app id.",
  },
  {
    slug: MarketplaceSlug.SHOPEE,
    name: "Shopee",
    countryCode: "SG",
    flag: "🇸🇬",
    hasOfficialApi: false,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Open Platform is seller-facing, not search-facing.",
  },
  {
    slug: MarketplaceSlug.WALMART,
    name: "Walmart",
    countryCode: "US",
    flag: "🇺🇸",
    hasOfficialApi: true,
    adapterStatus: AdapterStatus.PENDING_INTEGRATION,
    integrationNote: "Affiliate API available to approved partners.",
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
  },
] as const;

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
