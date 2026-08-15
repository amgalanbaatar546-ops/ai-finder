import type { Prisma, Product } from "@prisma/client";

import type { ProductDto } from "@/types/dto/product.dto";

/**
 * Row → DTO mapping for products.
 *
 * The only interesting work here is leaving `Prisma.Decimal` behind.
 * `Decimal` instances do not survive the RSC boundary — React cannot serialise
 * a class instance — and the failure is a runtime error in the middle of a
 * render rather than a compile error, so the conversion happens once, here,
 * where it is visible.
 */

/** `Decimal | null` → `number | null`, tolerating a plain number. */
function toNumber(value: Prisma.Decimal | number | null): number | null {
  if (value === null) return null;
  const parsed = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * `specifications` is `Json?`. Prisma types it as `JsonValue`, which is
 * anything at all — so it is narrowed rather than cast. A malformed value
 * yields an empty record instead of crashing a product page.
 */
function toSpecifications(value: Prisma.JsonValue | null): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const output: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string") output[key] = entry;
    else if (typeof entry === "number" || typeof entry === "boolean") output[key] = String(entry);
  }
  return output;
}

export function toProductDto(
  product: Product & { category?: { name: string } | null },
): ProductDto {
  const length = toNumber(product.lengthCm);
  const width = toNumber(product.widthCm);
  const height = toNumber(product.heightCm);

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: null,
    category: product.category?.name ?? null,
    model: product.model,
    color: product.color,
    size: product.size,
    material: product.material,
    description: product.description,
    condition: product.condition,
    gtin: product.gtin,
    hsCode: product.hsCode,
    keywords: product.keywords,
    specifications: toSpecifications(product.specifications),
    estimatedRetailPriceUsd: toNumber(product.estimatedRetailPrice),
    weightKg: toNumber(product.weightKg),
    // Partial dimensions cannot drive a volumetric-weight estimate, so an
    // incomplete set is reported as absent rather than half-present.
    dimensionsCm:
      length !== null && width !== null && height !== null ? { length, width, height } : null,
    aiConfidence: product.aiConfidence,
    primaryImageUrl: product.primaryImageUrl,
  };
}

type ProductWithBrand = Product & {
  brand?: { name: string } | null;
  category?: { name: string } | null;
};

/** Variant used where the brand relation was included in the query. */
export function toProductDtoWithBrand(product: ProductWithBrand): ProductDto {
  return { ...toProductDto(product), brand: product.brand?.name ?? null };
}
