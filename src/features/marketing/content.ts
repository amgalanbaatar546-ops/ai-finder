import {
  BadgeCheck,
  Camera,
  Globe2,
  Package,
  PiggyBank,
  Receipt,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from "lucide-react";

import { MARKETPLACES, SOURCE_COUNTRIES } from "@/constants/marketplaces";

/**
 * Landing page structure — ids, icons and figures. No copy.
 *
 * Every string a visitor reads lives in `src/i18n/dictionaries`, keyed by the
 * ids below. That split is what lets copy be reviewed or translated without
 * anyone opening a component, and it makes a missing translation a compile
 * error rather than a blank section.
 */

export type HowItWorksStepId =
  "upload" | "identify" | "compare" | "landedCost" | "request" | "track";

export const HOW_IT_WORKS: ReadonlyArray<{ id: HowItWorksStepId; icon: LucideIcon }> = [
  { id: "upload", icon: Camera },
  { id: "identify", icon: ScanSearch },
  { id: "compare", icon: Globe2 },
  { id: "landedCost", icon: Receipt },
  { id: "request", icon: Package },
  { id: "track", icon: Truck },
];

export type BenefitId = "transparentPrice" | "noForeignCard" | "customs" | "aiAccuracy";

export const BENEFITS: ReadonlyArray<{ id: BenefitId; icon: LucideIcon }> = [
  { id: "transparentPrice", icon: PiggyBank },
  { id: "noForeignCard", icon: BadgeCheck },
  { id: "customs", icon: ShieldCheck },
  { id: "aiAccuracy", icon: Sparkles },
];

export type StatId = "marketplaces" | "countries" | "aimags" | "reviewTime";

/**
 * Figures are derived from configuration wherever possible, so they stay true
 * as the product changes instead of becoming a claim nobody re-checks.
 * `verified: false` marks the one value that is asserted rather than derived —
 * it must be backed by a real, auditable measurement before launch.
 */
export const STATS: ReadonlyArray<{ id: StatId; value: string; verified: boolean }> = [
  { id: "marketplaces", value: String(MARKETPLACES.length), verified: true },
  { id: "countries", value: String(SOURCE_COUNTRIES.length), verified: true },
  // Mongolia's 21 aimags — an administrative fact, not a marketing claim.
  { id: "aimags", value: "21", verified: true },
  { id: "reviewTime", value: "24ц", verified: false },
];

export type PricingTierId = "free" | "plus" | "pro";

/**
 * Fee percentages mirror the `ServiceFeeTier` rows created by the seed. That
 * table is the runtime source of truth: changing a rate there without updating
 * this list would show a customer one number and charge another.
 */
export const PRICING_TIERS: ReadonlyArray<{
  id: PricingTierId;
  fee: string;
  highlighted: boolean;
}> = [
  { id: "free", fee: "8%", highlighted: false },
  { id: "plus", fee: "5%", highlighted: true },
  { id: "pro", fee: "3%", highlighted: false },
];

export type FaqId =
  | "whoWeAre"
  | "finalPrice"
  | "whatAiDoes"
  | "customsAccuracy"
  | "deliveryTime"
  | "damaged"
  | "otherMarketplace"
  | "membership";

export const FAQ_IDS: readonly FaqId[] = [
  "whoWeAre",
  "finalPrice",
  "whatAiDoes",
  "customsAccuracy",
  "deliveryTime",
  "damaged",
  "otherMarketplace",
  "membership",
];
