import type { AiProviderKind, ProductCondition } from "@prisma/client";

/**
 * The AI vision contract.
 *
 * One interface, several implementations, resolved from `AI_PROVIDER` at boot
 * (see `./index.ts`). The interface exists before the second implementation on
 * purpose: the identification call is the most expensive dependency in the
 * product, and vendor pricing, latency and availability all move. Swapping
 * providers must be an environment change, not a refactor.
 *
 * Everything here is framework-free — no React, no Next.js, no Prisma client —
 * so the provider layer is unit-testable without a harness.
 */

/**
 * Image formats every supported vision model accepts. Anything else is
 * rejected before we pay for a call that was always going to fail.
 */
export const SUPPORTED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

export type SupportedImageMimeType = (typeof SUPPORTED_IMAGE_MIME_TYPES)[number];

export function isSupportedImageMimeType(value: string): value is SupportedImageMimeType {
  return (SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(value);
}

export interface AiImage {
  /** Raw bytes, base64-encoded. Without a `data:` URI prefix. */
  base64: string;
  mimeType: SupportedImageMimeType;
}

export interface ProductDimensionsCm {
  length: number;
  width: number;
  height: number;
}

/**
 * What the vision call resolves a photograph into. Shaped to fill `Product`
 * without a translation step in between.
 *
 * Language split, and why it is not an oversight:
 * `name`, `brand`, `model`, `keywords` and `searchQueries` stay in the script
 * the item is actually sold under internationally, because they are marketplace
 * **search keys** — a Cyrillic transliteration of "Nike Air Force 1" matches
 * nothing on eBay. `description` is Mongolian, because it is the only field a
 * customer reads as prose.
 */
export interface ProductIdentity {
  /** Full product title as a marketplace would list it. */
  name: string;
  brand: string | null;
  /** Manufacturer's model or part number, when it is legible or well known. */
  model: string | null;
  /** Free-text category guess; resolved against the `Category` tree upstream. */
  category: string | null;
  color: string | null;
  size: string | null;
  material: string | null;
  /** Mongolian, one or two sentences. The only prose a customer sees. */
  description: string | null;
  condition: ProductCondition;
  /** Only when a barcode is legible in the photograph — never inferred. */
  gtin: string | null;
  /** Harmonised System heading, 6 digits. Feeds the customs estimate. */
  hsCode: string | null;
  keywords: string[];
  /** Ready-to-use marketplace query strings, most specific first. */
  searchQueries: string[];
  /** Attributes the model read off the item; free-form by design. */
  specifications: Record<string, string>;
  estimatedRetailPriceUsd: number | null;
  /** Packaged shipping weight — the estimator's input, not the item's net weight. */
  weightKg: number | null;
  dimensionsCm: ProductDimensionsCm | null;
  /** 0–1. The caller decides what is too low to act on; the provider does not. */
  confidence: number;
}

/**
 * Per-call telemetry. Written onto `SearchQuery`, which doubles as the ledger
 * for AI spend — this is what makes unit economics observable rather than a
 * surprise on the monthly invoice.
 */
export interface AiUsage {
  provider: AiProviderKind;
  model: string;
  latencyMs: number;
  tokensIn: number | null;
  tokensOut: number | null;
  /**
   * `null` when the model is absent from the pricing table. A missing number is
   * honest; a fabricated zero would quietly understate the cost of every search.
   */
  costUsd: number | null;
}

export interface AnalyseImageOptions {
  /** Optional customer hint ("гутал", "энэ утасны загвар"), passed verbatim. */
  hint?: string;
  /** Caller-owned cancellation, combined with the provider's own timeout. */
  signal?: AbortSignal;
}

export interface AnalyseImageResult {
  identity: ProductIdentity;
  usage: AiUsage;
}

export interface AIProvider {
  /** Matches the Prisma enum, so telemetry is written without a mapping table. */
  readonly kind: AiProviderKind;
  /** The exact model id billed for — recorded per search, never assumed. */
  readonly model: string;
  analyseImage(image: AiImage, options?: AnalyseImageOptions): Promise<AnalyseImageResult>;
}
