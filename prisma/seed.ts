/**
 * Database seed.
 *
 * Seeds *reference data only* — the currencies, countries, marketplaces,
 * tariffs and fee tiers that the price, shipping and customs engines read on
 * every request. Without these rows the application is not merely empty, it is
 * non-functional, which is why this runs in every environment including
 * production (`prisma migrate deploy && prisma db seed`).
 *
 * Every write is an idempotent `upsert` keyed on a natural unique column, so
 * re-running is always safe and never duplicates. Where a row carries
 * operator-editable values (a fee percentage, a trust score), the update branch
 * deliberately leaves them alone — a redeploy must not silently revert a
 * change an administrator made in the admin panel.
 *
 * Run: npm run db:seed
 */

import {
  AdapterStatus,
  MembershipTier,
  PrismaClient,
  ShippingMethod,
  SettingValueType,
  UserRole,
} from "@prisma/client";

import { MARKETPLACES } from "../src/constants/marketplaces";

const prisma = new PrismaClient();

// -----------------------------------------------------------------------------
// Currencies
// -----------------------------------------------------------------------------

const CURRENCIES = [
  { code: "MNT", name: "Mongolian Tögrög", symbol: "₮", decimalDigits: 0, sortOrder: 0 },
  { code: "USD", name: "US Dollar", symbol: "$", decimalDigits: 2, sortOrder: 1 },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", decimalDigits: 2, sortOrder: 2 },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", decimalDigits: 0, sortOrder: 3 },
  { code: "KRW", name: "South Korean Won", symbol: "₩", decimalDigits: 0, sortOrder: 4 },
  { code: "EUR", name: "Euro", symbol: "€", decimalDigits: 2, sortOrder: 5 },
  { code: "GBP", name: "British Pound", symbol: "£", decimalDigits: 2, sortOrder: 6 },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", decimalDigits: 2, sortOrder: 7 },
] as const;

// -----------------------------------------------------------------------------
// Countries
// -----------------------------------------------------------------------------

const COUNTRIES = [
  {
    code: "MN",
    name: "Mongolia",
    nativeName: "Монгол",
    currencyCode: "MNT",
    callingCode: "+976",
    region: "Asia",
    flagEmoji: "🇲🇳",
    isSourceMarket: true,
    isDestination: true,
  },
  {
    code: "US",
    name: "United States",
    nativeName: "United States",
    currencyCode: "USD",
    callingCode: "+1",
    region: "Americas",
    flagEmoji: "🇺🇸",
    isSourceMarket: true,
    isDestination: false,
  },
  {
    code: "CN",
    name: "China",
    nativeName: "中国",
    currencyCode: "CNY",
    callingCode: "+86",
    region: "Asia",
    flagEmoji: "🇨🇳",
    isSourceMarket: true,
    isDestination: false,
  },
  {
    code: "JP",
    name: "Japan",
    nativeName: "日本",
    currencyCode: "JPY",
    callingCode: "+81",
    region: "Asia",
    flagEmoji: "🇯🇵",
    isSourceMarket: true,
    isDestination: false,
  },
  {
    code: "KR",
    name: "South Korea",
    nativeName: "대한민국",
    currencyCode: "KRW",
    callingCode: "+82",
    region: "Asia",
    flagEmoji: "🇰🇷",
    isSourceMarket: true,
    isDestination: false,
  },
  {
    code: "DE",
    name: "Germany",
    nativeName: "Deutschland",
    currencyCode: "EUR",
    callingCode: "+49",
    region: "Europe",
    flagEmoji: "🇩🇪",
    isSourceMarket: true,
    isDestination: false,
  },
  {
    code: "GB",
    name: "United Kingdom",
    nativeName: "United Kingdom",
    currencyCode: "GBP",
    callingCode: "+44",
    region: "Europe",
    flagEmoji: "🇬🇧",
    isSourceMarket: true,
    isDestination: false,
  },
  {
    code: "SG",
    name: "Singapore",
    nativeName: "Singapore",
    currencyCode: "SGD",
    callingCode: "+65",
    region: "Asia",
    flagEmoji: "🇸🇬",
    isSourceMarket: true,
    isDestination: false,
  },
] as const;

// -----------------------------------------------------------------------------
// Warehouses — consolidation points in each source market
// -----------------------------------------------------------------------------

const WAREHOUSES = [
  {
    code: "US-PDX",
    name: "Portland Consolidation Center",
    countryCode: "US",
    city: "Portland",
    addressLine1: "Warehouse address to be confirmed",
  },
  {
    code: "CN-CAN",
    name: "Guangzhou Consolidation Center",
    countryCode: "CN",
    city: "Guangzhou",
    addressLine1: "Warehouse address to be confirmed",
  },
  {
    code: "JP-NRT",
    name: "Narita Consolidation Center",
    countryCode: "JP",
    city: "Narita",
    addressLine1: "Warehouse address to be confirmed",
  },
  {
    code: "KR-ICN",
    name: "Incheon Consolidation Center",
    countryCode: "KR",
    city: "Incheon",
    addressLine1: "Warehouse address to be confirmed",
  },
] as const;

// -----------------------------------------------------------------------------
// Shipping tariffs
// -----------------------------------------------------------------------------
// Weight-banded rates in USD, quoted from each origin into Mongolia. These are
// planning defaults derived from typical forwarder pricing; operations replaces
// them with contracted carrier rates through the admin panel. Bands are
// contiguous and non-overlapping so exactly one row matches any weight.

interface ShippingRateSeed {
  origin: string;
  method: ShippingMethod;
  minWeightKg: number;
  maxWeightKg: number;
  baseFee: number;
  pricePerKg: number;
  minTransitDays: number;
  maxTransitDays: number;
  priority: number;
}

const SHIPPING_RATES: ShippingRateSeed[] = [
  // China — the dominant source market, so it gets the full method spread.
  {
    origin: "CN",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 0,
    maxWeightKg: 2,
    baseFee: 12,
    pricePerKg: 7.5,
    minTransitDays: 4,
    maxTransitDays: 8,
    priority: 10,
  },
  {
    origin: "CN",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 2,
    maxWeightKg: 20,
    baseFee: 15,
    pricePerKg: 6.5,
    minTransitDays: 4,
    maxTransitDays: 8,
    priority: 10,
  },
  {
    origin: "CN",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 20,
    maxWeightKg: 1000,
    baseFee: 25,
    pricePerKg: 5.5,
    minTransitDays: 5,
    maxTransitDays: 10,
    priority: 10,
  },
  {
    origin: "CN",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 0,
    maxWeightKg: 2,
    baseFee: 8,
    pricePerKg: 5,
    minTransitDays: 7,
    maxTransitDays: 14,
    priority: 10,
  },
  {
    origin: "CN",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 2,
    maxWeightKg: 20,
    baseFee: 10,
    pricePerKg: 4.2,
    minTransitDays: 7,
    maxTransitDays: 14,
    priority: 10,
  },
  {
    origin: "CN",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 20,
    maxWeightKg: 1000,
    baseFee: 18,
    pricePerKg: 3.6,
    minTransitDays: 8,
    maxTransitDays: 16,
    priority: 10,
  },
  {
    origin: "CN",
    method: ShippingMethod.RAIL_FREIGHT,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 15,
    pricePerKg: 2.4,
    minTransitDays: 14,
    maxTransitDays: 25,
    priority: 10,
  },
  {
    origin: "CN",
    method: ShippingMethod.ROAD_FREIGHT,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 12,
    pricePerKg: 2.1,
    minTransitDays: 10,
    maxTransitDays: 20,
    priority: 10,
  },

  // United States
  {
    origin: "US",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 0,
    maxWeightKg: 2,
    baseFee: 22,
    pricePerKg: 16,
    minTransitDays: 6,
    maxTransitDays: 12,
    priority: 10,
  },
  {
    origin: "US",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 2,
    maxWeightKg: 1000,
    baseFee: 28,
    pricePerKg: 14,
    minTransitDays: 6,
    maxTransitDays: 12,
    priority: 10,
  },
  {
    origin: "US",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 0,
    maxWeightKg: 2,
    baseFee: 16,
    pricePerKg: 11,
    minTransitDays: 12,
    maxTransitDays: 21,
    priority: 10,
  },
  {
    origin: "US",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 2,
    maxWeightKg: 1000,
    baseFee: 20,
    pricePerKg: 9.5,
    minTransitDays: 12,
    maxTransitDays: 21,
    priority: 10,
  },
  {
    origin: "US",
    method: ShippingMethod.SEA_FREIGHT,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 40,
    pricePerKg: 3.2,
    minTransitDays: 35,
    maxTransitDays: 55,
    priority: 10,
  },

  // Japan
  {
    origin: "JP",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 0,
    maxWeightKg: 2,
    baseFee: 18,
    pricePerKg: 12,
    minTransitDays: 5,
    maxTransitDays: 9,
    priority: 10,
  },
  {
    origin: "JP",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 2,
    maxWeightKg: 1000,
    baseFee: 22,
    pricePerKg: 10.5,
    minTransitDays: 5,
    maxTransitDays: 9,
    priority: 10,
  },
  {
    origin: "JP",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 14,
    pricePerKg: 8,
    minTransitDays: 9,
    maxTransitDays: 16,
    priority: 10,
  },

  // South Korea
  {
    origin: "KR",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 0,
    maxWeightKg: 2,
    baseFee: 16,
    pricePerKg: 11,
    minTransitDays: 4,
    maxTransitDays: 8,
    priority: 10,
  },
  {
    origin: "KR",
    method: ShippingMethod.AIR_EXPRESS,
    minWeightKg: 2,
    maxWeightKg: 1000,
    baseFee: 20,
    pricePerKg: 9.5,
    minTransitDays: 4,
    maxTransitDays: 8,
    priority: 10,
  },
  {
    origin: "KR",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 12,
    pricePerKg: 7.5,
    minTransitDays: 8,
    maxTransitDays: 15,
    priority: 10,
  },

  // Europe
  {
    origin: "DE",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 24,
    pricePerKg: 12,
    minTransitDays: 12,
    maxTransitDays: 22,
    priority: 10,
  },
  {
    origin: "GB",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 24,
    pricePerKg: 12.5,
    minTransitDays: 12,
    maxTransitDays: 22,
    priority: 10,
  },
  {
    origin: "SG",
    method: ShippingMethod.AIR_STANDARD,
    minWeightKg: 0,
    maxWeightKg: 1000,
    baseFee: 15,
    pricePerKg: 9,
    minTransitDays: 8,
    maxTransitDays: 15,
    priority: 10,
  },
];

// -----------------------------------------------------------------------------
// Categories
// -----------------------------------------------------------------------------
// `hsCodePrefix` is what lets the customs engine pick a duty rate before a
// human has classified the item — the AI assigns a category, the category
// implies an HS chapter.

const CATEGORIES = [
  {
    slug: "electronics",
    name: "Electronics",
    iconName: "Smartphone",
    hsCodePrefix: "85",
    sortOrder: 1,
  },
  {
    slug: "computers",
    name: "Computers & Tablets",
    iconName: "Laptop",
    hsCodePrefix: "8471",
    sortOrder: 2,
  },
  {
    slug: "fashion",
    name: "Clothing & Fashion",
    iconName: "Shirt",
    hsCodePrefix: "61",
    sortOrder: 3,
  },
  {
    slug: "footwear",
    name: "Shoes & Footwear",
    iconName: "Footprints",
    hsCodePrefix: "64",
    sortOrder: 4,
  },
  {
    slug: "beauty",
    name: "Beauty & Personal Care",
    iconName: "Sparkles",
    hsCodePrefix: "33",
    sortOrder: 5,
  },
  { slug: "home", name: "Home & Kitchen", iconName: "House", hsCodePrefix: "94", sortOrder: 6 },
  {
    slug: "sports",
    name: "Sports & Outdoors",
    iconName: "Dumbbell",
    hsCodePrefix: "95",
    sortOrder: 7,
  },
  { slug: "toys", name: "Toys & Games", iconName: "ToyBrick", hsCodePrefix: "9503", sortOrder: 8 },
  {
    slug: "auto-parts",
    name: "Automotive Parts",
    iconName: "Car",
    hsCodePrefix: "87",
    sortOrder: 9,
  },
  {
    slug: "tools",
    name: "Tools & Hardware",
    iconName: "Wrench",
    hsCodePrefix: "82",
    sortOrder: 10,
  },
  { slug: "baby", name: "Baby & Kids", iconName: "Baby", hsCodePrefix: "9503", sortOrder: 11 },
  {
    slug: "health",
    name: "Health & Wellness",
    iconName: "HeartPulse",
    hsCodePrefix: "30",
    sortOrder: 12,
  },
  { slug: "other", name: "Other", iconName: "Package", hsCodePrefix: null, sortOrder: 99 },
] as const;

// -----------------------------------------------------------------------------
// Platform settings
// -----------------------------------------------------------------------------

const SETTINGS = [
  {
    key: "platform.settlement_currency",
    value: "MNT",
    valueType: SettingValueType.STRING,
    group: "pricing",
    label: "Settlement currency",
    description: "Currency customers are quoted and pay in.",
    isPublic: true,
  },
  {
    key: "platform.base_currency",
    value: "USD",
    valueType: SettingValueType.STRING,
    group: "pricing",
    label: "Comparison base currency",
    description: "All marketplace prices are normalised to this currency before comparison.",
    isPublic: false,
  },
  {
    key: "pricing.fx_margin",
    value: "0.02",
    valueType: SettingValueType.NUMBER,
    group: "pricing",
    label: "FX margin",
    description:
      "Buffer applied over the mid-market rate to absorb intra-day movement. Stored as a fraction.",
    isPublic: false,
  },
  {
    key: "orders.auto_approve_limit_usd",
    value: "0",
    valueType: SettingValueType.NUMBER,
    group: "orders",
    label: "Auto-approval limit (USD)",
    description: "Order requests below this value skip manual review. Zero disables auto-approval.",
    isPublic: false,
  },
  {
    key: "orders.accepting_requests",
    value: "true",
    valueType: SettingValueType.BOOLEAN,
    group: "orders",
    label: "Accepting order requests",
    description: "Master switch. Turn off to pause intake during a holiday or capacity crunch.",
    isPublic: true,
  },
  {
    key: "ai.max_free_searches_per_day",
    value: "10",
    valueType: SettingValueType.NUMBER,
    group: "ai",
    label: "Free daily searches",
    description: "Per-user AI analysis ceiling on the free tier.",
    isPublic: true,
  },
  {
    key: "support.response_time_hours",
    value: "24",
    valueType: SettingValueType.NUMBER,
    group: "support",
    label: "Target first response (hours)",
    isPublic: true,
  },
] as const;

// -----------------------------------------------------------------------------

async function seedCurrencies() {
  for (const currency of CURRENCIES) {
    await prisma.currency.upsert({
      where: { code: currency.code },
      create: currency,
      // Names and symbols are ours to correct; `isActive` belongs to the admin.
      update: {
        name: currency.name,
        symbol: currency.symbol,
        decimalDigits: currency.decimalDigits,
        sortOrder: currency.sortOrder,
      },
    });
  }
  console.log(`✓ ${CURRENCIES.length} currencies`);
}

async function seedCountries() {
  for (const country of COUNTRIES) {
    await prisma.country.upsert({
      where: { code: country.code },
      create: country,
      update: {
        name: country.name,
        nativeName: country.nativeName,
        currencyCode: country.currencyCode,
        callingCode: country.callingCode,
        region: country.region,
        flagEmoji: country.flagEmoji,
      },
    });
  }
  console.log(`✓ ${COUNTRIES.length} countries`);
}

async function seedExchangeRates() {
  /**
   * A single placeholder rate so the price engine has something to resolve
   * before the FX job runs for the first time. `source` marks it clearly as a
   * seed value — the engine prefers the most recent row, so the first real
   * fetch supersedes this immediately.
   */
  const fetchedAt = new Date("2026-01-01T00:00:00.000Z");
  const placeholderRates = [
    { baseCode: "USD", quoteCode: "MNT", rate: 3450 },
    { baseCode: "USD", quoteCode: "CNY", rate: 7.1 },
    { baseCode: "USD", quoteCode: "JPY", rate: 150 },
    { baseCode: "USD", quoteCode: "KRW", rate: 1350 },
    { baseCode: "USD", quoteCode: "EUR", rate: 0.92 },
    { baseCode: "USD", quoteCode: "GBP", rate: 0.79 },
    { baseCode: "USD", quoteCode: "SGD", rate: 1.34 },
  ];

  for (const rate of placeholderRates) {
    await prisma.exchangeRate.upsert({
      where: {
        baseCode_quoteCode_fetchedAt: {
          baseCode: rate.baseCode,
          quoteCode: rate.quoteCode,
          fetchedAt,
        },
      },
      create: { ...rate, fetchedAt, source: "seed-placeholder" },
      update: {},
    });
  }
  console.log(`✓ ${placeholderRates.length} placeholder exchange rates`);
}

async function seedMarketplaces() {
  for (const [index, marketplace] of MARKETPLACES.entries()) {
    await prisma.marketplace.upsert({
      where: { slug: marketplace.slug },
      create: {
        slug: marketplace.slug,
        name: marketplace.name,
        countryCode: marketplace.countryCode,
        websiteUrl: `https://${marketplace.name.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
        hasOfficialApi: marketplace.hasOfficialApi,
        adapterStatus: marketplace.adapterStatus,
        sortOrder: index,
      },
      // Adapter status is the honest record of what is actually wired, so it
      // is kept in sync with the code. Trust score and enablement are the
      // admin's, and are never overwritten here.
      update: {
        name: marketplace.name,
        countryCode: marketplace.countryCode,
        hasOfficialApi: marketplace.hasOfficialApi,
        adapterStatus: marketplace.adapterStatus,
        sortOrder: index,
      },
    });
  }

  const implemented = MARKETPLACES.filter(
    (marketplace) => marketplace.adapterStatus === AdapterStatus.IMPLEMENTED,
  ).length;
  console.log(
    `✓ ${MARKETPLACES.length} marketplaces (${implemented} with live adapters, ${MARKETPLACES.length - implemented} pending integration)`,
  );
}

async function seedWarehouses() {
  for (const warehouse of WAREHOUSES) {
    await prisma.warehouse.upsert({
      where: { code: warehouse.code },
      create: warehouse,
      update: { name: warehouse.name, city: warehouse.city },
    });
  }
  console.log(`✓ ${WAREHOUSES.length} warehouses`);
}

async function seedShippingRates() {
  // No natural unique key on the tariff table, so replace the seeded set
  // wholesale. Safe because operations edits rates through the admin panel,
  // which writes rows with a higher `priority` that this never touches.
  await prisma.shippingRate.deleteMany({ where: { priority: 10 } });

  await prisma.shippingRate.createMany({
    data: SHIPPING_RATES.map((rate) => ({
      originCountryCode: rate.origin,
      destinationCountryCode: "MN",
      method: rate.method,
      minWeightKg: rate.minWeightKg,
      maxWeightKg: rate.maxWeightKg,
      baseFee: rate.baseFee,
      pricePerKg: rate.pricePerKg,
      minTransitDays: rate.minTransitDays,
      maxTransitDays: rate.maxTransitDays,
      currencyCode: "USD",
      priority: rate.priority,
    })),
  });
  console.log(`✓ ${SHIPPING_RATES.length} shipping rates`);
}

async function seedCategories() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: {
        name: category.name,
        iconName: category.iconName,
        hsCodePrefix: category.hsCodePrefix,
        sortOrder: category.sortOrder,
      },
    });
  }
  console.log(`✓ ${CATEGORIES.length} categories`);
}

async function seedCustomsRules() {
  /**
   * Mongolian import taxation, as a default rule set:
   *   • Customs duty — 5% ad valorem on most goods.
   *   • VAT — 10% on the customs value plus duty.
   *
   * These are the general rates. Preferential rates, exemptions and excise
   * goods are handled by more specific rows keyed on an HS prefix, which win
   * because the resolver prefers the longest matching prefix. Rates are stored
   * as fractions and are temporally versioned, so an order placed today
   * reprices correctly after a future rate change.
   */
  const effectiveFrom = new Date("2026-01-01T00:00:00.000Z");

  const existing = await prisma.customsRule.findFirst({
    where: { destinationCountryCode: "MN", hsCodePrefix: null, effectiveFrom },
  });

  if (!existing) {
    await prisma.customsRule.create({
      data: {
        destinationCountryCode: "MN",
        hsCodePrefix: null,
        dutyRate: 0.05,
        vatRate: 0.1,
        deMinimisValue: 0,
        currencyCode: "USD",
        effectiveFrom,
        notes:
          "General Mongolian import rates: 5% customs duty, 10% VAT. Verify against the current customs tariff before launch and add HS-specific overrides for excise and exempt goods.",
      },
    });
  }
  console.log("✓ Customs rules (Mongolia default)");
}

async function seedServiceFeeTiers() {
  /**
   * Commission by membership tier, matching the published pricing page.
   * A minimum fee protects the unit economics on small orders, where the
   * fixed cost of purchasing and clearing an item does not scale down.
   */
  const tiers = [
    { membershipTier: MembershipTier.FREE, percentageFee: 0.08, minFee: 3 },
    { membershipTier: MembershipTier.PLUS, percentageFee: 0.05, minFee: 2 },
    { membershipTier: MembershipTier.PRO, percentageFee: 0.03, minFee: 1.5 },
  ];

  for (const tier of tiers) {
    const existing = await prisma.serviceFeeTier.findFirst({
      where: { membershipTier: tier.membershipTier, minOrderUsd: 0 },
    });

    if (!existing) {
      await prisma.serviceFeeTier.create({
        data: {
          membershipTier: tier.membershipTier,
          minOrderUsd: 0,
          maxOrderUsd: null,
          percentageFee: tier.percentageFee,
          flatFee: 0,
          minFee: tier.minFee,
          currencyCode: "USD",
        },
      });
    }
  }
  console.log(`✓ ${tiers.length} service fee tiers`);
}

async function seedSettings() {
  for (const setting of SETTINGS) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      create: setting,
      // Values are operator-owned once created — only the descriptive metadata
      // is refreshed, so a redeploy never reverts a deliberate change.
      update: {
        label: setting.label,
        group: setting.group,
        valueType: setting.valueType,
        isPublic: setting.isPublic,
      },
    });
  }
  console.log(`✓ ${SETTINGS.length} platform settings`);
}

async function seedAdminUser() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();

  if (!email) {
    console.log("• SEED_ADMIN_EMAIL not set — skipping admin bootstrap");
    return;
  }

  /**
   * Creates the account shell only. There is no password: the user signs in
   * with the magic link or OAuth provider for this address, and the adapter
   * links the identity on first sign-in. Seeding credentials would put a
   * long-lived shared secret into an environment variable.
   */
  await prisma.user.upsert({
    where: { email },
    create: { email, name: "Administrator", role: UserRole.ADMIN },
    update: { role: UserRole.ADMIN },
  });

  console.log(`✓ Admin user ${email}`);
}

async function main() {
  console.log("\nSeeding AI Shopping Finder reference data…\n");

  // Order matters: currencies before countries (FK), countries before
  // marketplaces, warehouses and tariffs.
  await seedCurrencies();
  await seedCountries();
  await seedExchangeRates();
  await seedMarketplaces();
  await seedWarehouses();
  await seedShippingRates();
  await seedCategories();
  await seedCustomsRules();
  await seedServiceFeeTiers();
  await seedSettings();
  await seedAdminUser();

  console.log("\nSeed complete.\n");
}

main()
  .catch((error) => {
    console.error("\nSeed failed:\n", error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
