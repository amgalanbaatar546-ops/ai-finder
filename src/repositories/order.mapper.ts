import type { Order, OrderItem, Prisma, TrackingEvent } from "@prisma/client";

import type {
  OrderDetailDto,
  OrderItemDto,
  OrderSummaryDto,
  OrderTimelineEventDto,
} from "@/types/dto/order.dto";

/**
 * Row → DTO mapping for orders.
 *
 * Every monetary column is `Decimal` in Postgres and `number` here. The
 * conversion is lossy in principle — `Decimal(14,4)` exceeds what a double can
 * represent exactly at the top of its range — and that is acceptable *only*
 * because nothing downstream computes with these values. They are snapshots of
 * an already-agreed total, rendered by `Intl` and never added up again. Any
 * code that needs to do arithmetic must read the `Decimal` server-side.
 */
function toNumber(value: Prisma.Decimal): number {
  return Number(value.toString());
}

function toNullableNumber(value: Prisma.Decimal | null): number | null {
  return value === null ? null : toNumber(value);
}

type OrderItemWithMarketplace = OrderItem & { marketplace: { name: string } };

export function toOrderItemDto(item: OrderItemWithMarketplace): OrderItemDto {
  return {
    id: item.id,
    productId: item.productId,
    title: item.titleSnapshot,
    url: item.urlSnapshot,
    thumbnailUrl: item.thumbnailSnapshot,
    marketplaceName: item.marketplace.name,
    quantity: item.quantity,
    unitPrice: toNumber(item.unitPrice),
    currencyCode: item.currencyCode,
    lineTotal: toNumber(item.lineTotal),
  };
}

type OrderWithSummaryData = Order & {
  items: Array<Pick<OrderItem, "quantity" | "thumbnailSnapshot">>;
};

export function toOrderSummaryDto(order: OrderWithSummaryData): OrderSummaryDto {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    currencyCode: order.currencyCode,
    totalAmount: toNumber(order.totalAmount),
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    thumbnailUrl: order.items.find((item) => item.thumbnailSnapshot)?.thumbnailSnapshot ?? null,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    createdAt: order.createdAt,
  };
}

export function toOrderTimelineEventDto(event: TrackingEvent): OrderTimelineEventDto {
  return {
    id: event.id,
    status: event.status,
    title: event.title,
    description: event.description,
    occurredAt: event.occurredAt,
  };
}

type OrderWithDetail = Order & {
  items: OrderItemWithMarketplace[];
  trackingEvents: TrackingEvent[];
};

export function toOrderDetailDto(order: OrderWithDetail): OrderDetailDto {
  return {
    ...toOrderSummaryDto(order),
    shippingMethod: order.shippingMethod,
    contactEmail: order.contactEmail,
    contactPhone: order.contactPhone,
    customerNote: order.customerNote,
    // `internalNote` is deliberately not read here. It is staff-only, and
    // `OrderDetailDto` has no field to hold it — the omission is enforced by
    // the type rather than by remembering.
    items: order.items.map(toOrderItemDto),
    costs: {
      itemsSubtotal: toNumber(order.itemsSubtotal),
      internationalShipping: toNumber(order.internationalShipping),
      domesticShipping: toNumber(order.domesticShipping),
      customsDuty: toNumber(order.customsDuty),
      importVat: toNumber(order.importVat),
      serviceFee: toNumber(order.serviceFee),
      discountAmount: toNumber(order.discountAmount),
      totalAmount: toNumber(order.totalAmount),
    },
    timeline: order.trackingEvents.map(toOrderTimelineEventDto),
  };
}

export { toNullableNumber };
