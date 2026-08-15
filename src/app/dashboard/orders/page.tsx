import { Package, ScanSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Container, Section } from "@/components/shared/container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { routes } from "@/constants/routes";
import { interpolate } from "@/i18n";
import { getRequestDictionary } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guards";
import { buildMetadata } from "@/lib/seo";
import { orderRepository } from "@/repositories/order.repository";
import type { OrderSummaryDto } from "@/types/dto/order.dto";
import { formatCurrency, formatDate } from "@/utils/format";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: dict.orders.metaTitle,
    description: dict.orders.metaDescription,
    path: routes.orders,
    noIndex: true,
  });
}

/**
 * The customer's orders.
 *
 * The list is scoped by `userId` inside the query rather than filtered after
 * fetching, so a mistake in this component cannot show one customer another's
 * orders — there is nothing here to filter wrongly.
 *
 * Submitting an order is Phase 4 and does not exist yet, so this renders an
 * empty state today. The query, the pagination and the status mapping are real:
 * the first order written by any means appears here without further work.
 */
export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const [user, dict, params] = await Promise.all([
    requireUser(routes.orders),
    getRequestDictionary(),
    searchParams,
  ]);
  const t = dict.orders;

  const page = Number(params.page ?? "1");
  const orders = await orderRepository.listForUser(user.id, {
    page: Number.isFinite(page) ? page : 1,
  });

  return (
    <Section className="py-10 sm:py-14">
      <Container className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">{t.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{t.description}</p>
        </header>

        {orders.items.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Package className="size-5" aria-hidden />
              </span>
              <h2 className="text-lg font-semibold">{t.emptyTitle}</h2>
              <p className="max-w-md text-sm text-muted-foreground">{t.emptyDescription}</p>
              <Button asChild className="mt-2">
                <Link href={routes.photoSearch}>
                  <ScanSearch className="size-4" />
                  {t.emptyCta}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.items.map((order) => (
              <li key={order.id}>
                <OrderRow order={order} dict={t} />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </Section>
  );
}

function OrderRow({
  order,
  dict,
}: {
  order: OrderSummaryDto;
  dict: Awaited<ReturnType<typeof getRequestDictionary>>["orders"];
}) {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-4 py-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-medium">{order.orderNumber}</span>
            <Badge variant="soft">{dict.statuses[order.status]}</Badge>
            <Badge variant="outline">{dict.paymentStatuses[order.paymentStatus]}</Badge>
          </div>
          <span className="text-sm text-muted-foreground">
            {interpolate(dict.itemCount, { count: String(order.itemCount) })} ·{" "}
            {formatDate(order.createdAt)}
          </span>
        </div>

        <div className="flex flex-col items-end gap-0.5">
          <span className="text-xs text-muted-foreground">{dict.total}</span>
          <span className="font-semibold tabular-nums">
            {formatCurrency(order.totalAmount, order.currencyCode)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
