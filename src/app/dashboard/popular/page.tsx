import { TrendingUp } from "lucide-react";
import type { Metadata } from "next";

import { Container, Section } from "@/components/shared/container";
import { Card, CardContent } from "@/components/ui/card";
import { routes } from "@/constants/routes";
import { interpolate } from "@/i18n";
import { getRequestDictionary } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guards";
import { buildMetadata } from "@/lib/seo";
import {
  orderRepository,
  POPULAR_LIMIT,
  POPULAR_WINDOW_DAYS,
} from "@/repositories/order.repository";
import { formatCurrency, formatNumber } from "@/utils/format";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: dict.popular.metaTitle,
    description: dict.popular.metaDescription,
    path: routes.popular,
    noIndex: true,
  });
}

/**
 * Most-ordered products over a rolling 30-day window.
 *
 * **The ranking is computed from our own orders, not from any marketplace's
 * bestseller feed.** That is not a shortcut. No marketplace we work with
 * publishes an accessible "most ordered last month" endpoint: Amazon's
 * bestseller data requires an approved Associates account with qualifying
 * sales, eBay has no such API at all, and Temu and Taobao publish nothing
 * public. Presenting invented figures as market demand would be worse than
 * useless — customers would make buying decisions on them.
 *
 * What this measures is real and is ours: what our customers actually ordered,
 * excluding orders that were cancelled, rejected or refunded. It is empty today
 * because there are no orders yet, and it fills itself the moment there are.
 */
export default async function PopularPage() {
  const [, dict] = await Promise.all([requireUser(routes.popular), getRequestDictionary()]);
  const t = dict.popular;

  const products = await orderRepository.listMostOrdered(POPULAR_WINDOW_DAYS, POPULAR_LIMIT);

  return (
    <Section className="py-10 sm:py-14">
      <Container className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">{t.title}</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {interpolate(t.description, { limit: String(POPULAR_LIMIT) })}
          </p>
        </header>

        {products.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <TrendingUp className="size-5" aria-hidden />
              </span>
              <h2 className="text-lg font-semibold">{t.emptyTitle}</h2>
              <p className="max-w-md text-sm text-muted-foreground">{t.emptyDescription}</p>
              <p className="max-w-md text-xs text-muted-foreground">{t.emptyNote}</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            {/* Wide content scrolls inside its own container so the page body
                never scrolls horizontally on a phone. */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="px-4 py-3 font-medium text-muted-foreground">
                      {t.rank}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium text-muted-foreground">
                      {t.product}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium text-muted-foreground"
                    >
                      {t.orders}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium text-muted-foreground"
                    >
                      {t.units}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium text-muted-foreground"
                    >
                      {t.lowestPrice}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product, index) => (
                    <tr key={product.productId} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-3 text-muted-foreground tabular-nums">{index + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{product.title}</span>
                          {product.brand || product.category ? (
                            <span className="text-xs text-muted-foreground">
                              {[product.brand, product.category].filter(Boolean).join(" · ")}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatNumber(product.orderCount)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatNumber(product.unitsOrdered)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {product.lowestUnitPriceUsd === null
                          ? "—"
                          : formatCurrency(product.lowestUnitPriceUsd, "USD")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </Container>
    </Section>
  );
}
