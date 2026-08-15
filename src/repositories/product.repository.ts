import "server-only";

import { Prisma, type Product } from "@prisma/client";

import { BaseRepository, type PrismaTransaction } from "@/repositories/base.repository";
import { toProductDtoWithBrand } from "@/repositories/product.mapper";
import type { ProductDto } from "@/types/dto/product.dto";
import { uniqueSlug } from "@/utils/slug";

/** The shape the AI layer resolves a photograph into, ready to persist. */
export interface ProductIdentityInput {
  name: string;
  brand: string | null;
  model: string | null;
  category: string | null;
  color: string | null;
  size: string | null;
  material: string | null;
  description: string | null;
  condition: Product["condition"];
  gtin: string | null;
  hsCode: string | null;
  keywords: string[];
  specifications: Record<string, string>;
  estimatedRetailPriceUsd: number | null;
  weightKg: number | null;
  dimensionsCm: { length: number; width: number; height: number } | null;
  confidence: number;
}

/**
 * Data access for the product catalogue.
 *
 * The catalogue is built by the AI layer rather than authored, so the central
 * problem here is **identity**: two customers photographing the same headphones
 * must land on one `Product` row, or the price history, the wishlist and the
 * "most ordered" board all fragment into near-duplicates.
 *
 * Resolution order, strongest evidence first:
 *
 *   1. `gtin` — a barcode read off the packaging is an exact global identifier.
 *      When present it is definitive and nothing else is consulted.
 *   2. brand + model — the manufacturer's own part number, scoped to the brand
 *      because model strings are not unique across manufacturers.
 *   3. Otherwise a new row. Deliberately: merging two products on a fuzzy name
 *      match would silently attach one customer's order to another's item, and
 *      a duplicate row is a far cheaper mistake to correct than a wrong merge.
 */
class ProductRepository extends BaseRepository {
  async findBySlug(slug: string): Promise<ProductDto | null> {
    const product = await this.db.product.findFirst({
      where: this.notDeleted({ slug }),
      include: { brand: true, category: true },
    });

    return product ? toProductDtoWithBrand(product) : null;
  }

  /**
   * The columns the landed-cost engine needs, and nothing else.
   *
   * A narrow `select` rather than the full row: this runs once per comparison
   * alongside a dozen marketplace calls, and the specifications JSON and image
   * gallery are pure weight on a query whose answer is four numbers. Returns
   * `null` for a soft-deleted product, so a stale search id cannot resurrect one
   * into a quote.
   */
  async findPricingInputs(productId: string): Promise<{
    weightKg: Prisma.Decimal | null;
    lengthCm: Prisma.Decimal | null;
    widthCm: Prisma.Decimal | null;
    heightCm: Prisma.Decimal | null;
    hsCode: string | null;
  } | null> {
    return this.db.product.findFirst({
      where: this.notDeleted({ id: productId }),
      select: {
        weightKg: true,
        lengthCm: true,
        widthCm: true,
        heightCm: true,
        hsCode: true,
      },
    });
  }

  /**
   * Finds the product this identification refers to, or creates it.
   *
   * Runs inside the caller's transaction when given one, so the product and the
   * `SearchQuery` row that references it are committed together — a search
   * pointing at a product that does not exist is not a state worth allowing.
   */
  async resolveFromIdentity(
    identity: ProductIdentityInput,
    tx?: PrismaTransaction,
  ): Promise<Product> {
    const db = tx ?? this.db;
    const existing = await this.findMatch(identity, db);
    if (existing) return this.enrich(existing, identity, db);

    const brandId = identity.brand ? await this.resolveBrandId(identity.brand, db) : null;

    return db.product.create({
      data: {
        slug: uniqueSlug(identity.name),
        name: identity.name,
        brandId,
        model: identity.model,
        color: identity.color,
        size: identity.size,
        material: identity.material,
        description: identity.description,
        condition: identity.condition,
        specifications: identity.specifications,
        gtin: identity.gtin,
        hsCode: identity.hsCode,
        keywords: identity.keywords,
        aiConfidence: identity.confidence,
        estimatedRetailPrice: toDecimal(identity.estimatedRetailPriceUsd, 4),
        estimatedRetailCurrency: identity.estimatedRetailPriceUsd === null ? null : "USD",
        weightKg: toDecimal(identity.weightKg, 3),
        lengthCm: toDecimal(identity.dimensionsCm?.length ?? null, 2),
        widthCm: toDecimal(identity.dimensionsCm?.width ?? null, 2),
        heightCm: toDecimal(identity.dimensionsCm?.height ?? null, 2),
        searchCount: 1,
      },
    });
  }

  private findMatch(
    identity: ProductIdentityInput,
    db: PrismaTransaction | typeof this.db,
  ): Promise<Product | null> {
    if (identity.gtin) {
      return db.product.findFirst({ where: { gtin: identity.gtin, deletedAt: null } });
    }

    if (identity.brand && identity.model) {
      return db.product.findFirst({
        where: {
          deletedAt: null,
          model: { equals: identity.model, mode: "insensitive" },
          brand: { is: { name: { equals: identity.brand, mode: "insensitive" } } },
        },
      });
    }

    return Promise.resolve(null);
  }

  /**
   * Counts the search and fills gaps a previous, less complete identification
   * left behind. Existing values are never overwritten: an earlier photo may
   * have shown the barcode this one does not, and staff corrections outrank
   * anything a model produces.
   */
  private enrich(
    product: Product,
    identity: ProductIdentityInput,
    db: PrismaTransaction | typeof this.db,
  ): Promise<Product> {
    return db.product.update({
      where: { id: product.id },
      data: {
        searchCount: { increment: 1 },
        gtin: product.gtin ?? identity.gtin,
        hsCode: product.hsCode ?? identity.hsCode,
        description: product.description ?? identity.description,
        color: product.color ?? identity.color,
        size: product.size ?? identity.size,
        material: product.material ?? identity.material,
        weightKg: product.weightKg ?? toDecimal(identity.weightKg, 3),
        // Confidence tracks the best identification we have ever made, not the
        // most recent one — a blurry re-upload must not downgrade a certain
        // match made from a clear photo.
        aiConfidence: Math.max(product.aiConfidence ?? 0, identity.confidence),
      },
    });
  }

  /**
   * Brands are created on demand. `Brand.normalized` exists for exactly this:
   * the same manufacturer arrives as "Nike", "NIKE" and " nike " from different
   * photos, and three rows would split one brand's catalogue three ways.
   *
   * An upsert against that unique column rather than find-then-create, because
   * two customers photographing the same new brand in the same second would
   * otherwise both find nothing and both insert.
   */
  private async resolveBrandId(
    name: string,
    db: PrismaTransaction | typeof this.db,
  ): Promise<string> {
    const display = name.trim();
    const normalized = display.toLowerCase();

    const brand = await db.brand.upsert({
      where: { normalized },
      update: {},
      create: { name: display, normalized, slug: uniqueSlug(display) },
      select: { id: true },
    });

    return brand.id;
  }
}

/**
 * `number | null` → `Decimal | null` at the exact scale of the target column.
 * Rounding here rather than letting Postgres do it means the value that was
 * validated is the value that is stored.
 */
function toDecimal(value: number | null, scale: number): Prisma.Decimal | null {
  return value === null ? null : new Prisma.Decimal(value.toFixed(scale));
}

export const productRepository = new ProductRepository();
