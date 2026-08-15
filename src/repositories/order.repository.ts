import "server-only";

import { OrderStatus } from "@prisma/client";

import { BaseRepository } from "@/repositories/base.repository";
import { toOrderDetailDto, toOrderSummaryDto } from "@/repositories/order.mapper";
import type { OrderDetailDto, OrderSummaryDto } from "@/types/dto/order.dto";
import type { PopularProductDto } from "@/types/dto/product.dto";
import { toOffsetPage, type OffsetPage, type OffsetPageRequest } from "@/types/pagination";

/**
 * Orders that must not count towards demand.
 *
 * A cancelled, rejected or refunded order is evidence that the purchase did
 * *not* happen. Counting it would let a burst of rejected requests push an item
 * to the top of the popularity board — the metric would measure intent to buy
 * rather than buying, and the board exists to tell a customer what other people
 * actually received.
 */
const NON_DEMAND_STATUSES = [
  OrderStatus.CANCELLED,
  OrderStatus.REJECTED,
  OrderStatus.REFUNDED,
] as const;

export const POPULAR_WINDOW_DAYS = 30;
export const POPULAR_LIMIT = 100;

/**
 * Data access for orders.
 *
 * Customer-facing reads are always scoped by `userId` in the query itself
 * rather than fetched and then checked, so a missing authorisation check
 * upstream returns nothing instead of returning someone else's order.
 */
class OrderRepository extends BaseRepository {
  async listForUser(
    userId: string,
    page: Partial<OffsetPageRequest>,
  ): Promise<OffsetPage<OrderSummaryDto>> {
    const { skip, take, page: currentPage, pageSize } = this.toSkipTake(page);
    const where = { userId };

    // One round trip. Two awaits would double the latency of the page.
    const [rows, total] = await this.db.$transaction([
      this.db.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { items: { select: { quantity: true, thumbnailSnapshot: true } } },
      }),
      this.db.order.count({ where }),
    ]);

    return toOffsetPage(rows.map(toOrderSummaryDto), total, { page: currentPage, pageSize });
  }

  /**
   * `userId` is part of the lookup, not a check afterwards. Guessing an order
   * number then belongs to nobody: the query simply finds no row.
   */
  async findForUserByNumber(userId: string, orderNumber: string): Promise<OrderDetailDto | null> {
    const order = await this.db.order.findFirst({
      where: { orderNumber, userId },
      include: {
        items: { include: { marketplace: { select: { name: true } } } },
        // Staff record internal notes on the same timeline, so the filter
        // belongs in the query. A mapper cannot un-leak a row it was handed.
        trackingEvents: {
          where: { isCustomerVisible: true },
          orderBy: { occurredAt: "desc" },
        },
      },
    });

    return order ? toOrderDetailDto(order) : null;
  }

  countForUser(userId: string): Promise<number> {
    return this.db.order.count({ where: { userId } });
  }

  /**
   * The "most ordered in the last N days" board.
   *
   * Aggregated on read rather than kept in a counter column: a cached count
   * drifts the first time an order is cancelled, and the drift is invisible
   * because nothing recomputes it. Postgres groups a month of order lines
   * cheaply against the `productId` index, and Phase 5's `DailyMetric` rollup
   * is where this moves if the table ever outgrows that.
   *
   * Ranked by units rather than by number of orders, so one customer buying ten
   * of something does not outrank ten customers buying one — the tie-break on
   * distinct lines is what separates genuine breadth of demand from a bulk buy.
   */
  async listMostOrdered(
    windowDays = POPULAR_WINDOW_DAYS,
    limit = POPULAR_LIMIT,
  ): Promise<PopularProductDto[]> {
    const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);

    const grouped = await this.db.orderItem.groupBy({
      by: ["productId"],
      where: {
        productId: { not: null },
        order: {
          createdAt: { gte: since },
          status: { notIn: [...NON_DEMAND_STATUSES] },
        },
      },
      _count: { _all: true },
      _sum: { quantity: true },
      _min: { unitPriceUsd: true },
      orderBy: [{ _sum: { quantity: "desc" } }, { _count: { productId: "desc" } }],
      take: limit,
    });

    if (grouped.length === 0) return [];

    const productIds = grouped
      .map((row) => row.productId)
      .filter((id): id is string => id !== null);

    const products = await this.db.product.findMany({
      where: { id: { in: productIds }, deletedAt: null },
      include: { brand: { select: { name: true } }, category: { select: { name: true } } },
    });

    const byId = new Map(products.map((product) => [product.id, product]));

    // The aggregate defines the ranking; the product lookup only decorates it.
    // A product soft-deleted since the order is dropped rather than rendered
    // as a blank row.
    return grouped.flatMap((row) => {
      const product = row.productId ? byId.get(row.productId) : undefined;
      if (!product) return [];

      return [
        {
          productId: product.id,
          title: product.name,
          thumbnailUrl: product.primaryImageUrl,
          brand: product.brand?.name ?? null,
          category: product.category?.name ?? null,
          orderCount: row._count._all,
          unitsOrdered: row._sum.quantity ?? 0,
          lowestUnitPriceUsd:
            row._min.unitPriceUsd === null ? null : Number(row._min.unitPriceUsd.toString()),
        },
      ];
    });
  }
}

export const orderRepository = new OrderRepository();
