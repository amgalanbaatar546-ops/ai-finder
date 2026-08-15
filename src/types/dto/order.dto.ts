import type { OrderStatus, PaymentStatus, ShippingMethod } from "@prisma/client";

/**
 * Order DTOs.
 *
 * Two rules govern this file.
 *
 * `internalNote` is absent by construction. It is staff-only, and the reliable
 * way to keep it out of a customer response is for the customer-facing type to
 * have no field to put it in — not a `delete` the next refactor forgets.
 *
 * Every monetary column is a `Decimal` in the database and a `number` here,
 * converted once in the mapper. These are snapshots of an already-agreed total,
 * so nothing downstream does arithmetic on them; the price engine works on
 * `Decimal` and writes the result, and the UI only ever formats what it is
 * given.
 */

/** One line of an order. Titles and prices are snapshots taken at submission. */
export interface OrderItemDto {
  id: string;
  productId: string | null;
  title: string;
  url: string;
  thumbnailUrl: string | null;
  marketplaceName: string;
  quantity: number;
  unitPrice: number;
  currencyCode: string;
  lineTotal: number;
}

/** Row in the customer's order list — enough to render a card, nothing more. */
export interface OrderSummaryDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  currencyCode: string;
  totalAmount: number;
  itemCount: number;
  /** First item's thumbnail, for the list avatar. */
  thumbnailUrl: string | null;
  estimatedDeliveryAt: Date | null;
  createdAt: Date;
}

/** Full detail for one order, including the cost breakdown the customer agreed to. */
export interface OrderDetailDto extends OrderSummaryDto {
  shippingMethod: ShippingMethod;
  contactEmail: string;
  contactPhone: string;
  customerNote: string | null;
  items: OrderItemDto[];
  costs: {
    itemsSubtotal: number;
    internationalShipping: number;
    domesticShipping: number;
    customsDuty: number;
    importVat: number;
    serviceFee: number;
    discountAmount: number;
    totalAmount: number;
  };
  timeline: OrderTimelineEventDto[];
}

/**
 * A customer-visible entry on the order timeline. Staff can record internal
 * notes on the same timeline, which is why the repository filters on
 * `isCustomerVisible` rather than the mapper — an unfiltered query that reaches
 * this mapper has already leaked.
 */
export interface OrderTimelineEventDto {
  id: string;
  status: OrderStatus | null;
  title: string;
  description: string | null;
  occurredAt: Date;
}
