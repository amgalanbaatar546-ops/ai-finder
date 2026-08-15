import type { ProductCondition } from "@prisma/client";

/**
 * Product DTOs.
 *
 * `Prisma.Decimal` is not serialisable across the RSC boundary, so every
 * monetary or dimensional value is converted to `number` by the mapper. That is
 * safe here and only here: these figures are AI estimates used for display and
 * for a shipping estimate, never for a customer's total. Order arithmetic stays
 * on `Decimal` in the price engine.
 */
export interface ProductDto {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  category: string | null;
  model: string | null;
  color: string | null;
  size: string | null;
  material: string | null;
  description: string | null;
  condition: ProductCondition;
  gtin: string | null;
  hsCode: string | null;
  keywords: string[];
  specifications: Record<string, string>;
  estimatedRetailPriceUsd: number | null;
  weightKg: number | null;
  dimensionsCm: { length: number; width: number; height: number } | null;
  /** 0–1 from the identifying vision call. The UI warns below a threshold. */
  aiConfidence: number | null;
  primaryImageUrl: string | null;
}

/**
 * One row of the "most ordered" board.
 *
 * `orderCount` and `unitsOrdered` are computed by aggregation, not stored — a
 * cached counter column would drift the first time an order is cancelled.
 */
export interface PopularProductDto {
  productId: string;
  title: string;
  thumbnailUrl: string | null;
  brand: string | null;
  category: string | null;
  /** Distinct orders containing this product in the window. */
  orderCount: number;
  /** Total quantity across those orders. */
  unitsOrdered: number;
  /** Cheapest unit price seen in the window, in USD. */
  lowestUnitPriceUsd: number | null;
}
