"use client";

import { AlertTriangle, ChevronDown, Info, RefreshCw, Star } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { compareOffers } from "@/actions/search.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { interpolate, type Dictionary } from "@/i18n";
import type { OfferComparisonDto, OfferDto } from "@/types/dto/offer.dto";
import type { SearchResultDto } from "@/types/dto/search.dto";
import { formatCurrency, formatDate, formatNumber } from "@/utils/format";

export interface MarketplaceOffersProps {
  result: SearchResultDto;
  dict: Dictionary["photoSearch"];
}

/**
 * The price comparison, rendered on our own page.
 *
 * This replaces an earlier version that could only link out to each
 * marketplace's own search. The difference is not cosmetic: a customer who
 * leaves for eBay is comparing an eBay price against a Rakuten price in yen,
 * neither of which is what the item costs them delivered to Ulaanbaatar. What
 * is shown here is the landed cost — goods, freight, duty, VAT and our fee — in
 * tögrög, which is the only figure they can actually act on.
 *
 * It is a **separate request** from the identification, and that separation is
 * what makes the page feel fast: identifying a photo is one slow paid AI call,
 * and the fan-out across marketplaces is several more seconds on top. Running
 * them as one request would leave the customer looking at a spinner for the sum
 * of both. Instead the identification renders the moment it lands, and the
 * prices fill in underneath it against a skeleton.
 *
 * It runs automatically. An earlier version gated it behind a button on the
 * theory that a customer might only want to know *what* the object was — but
 * that is not what anybody uploads a photo of a product to find out. Making
 * them ask twice for the answer they came for is a step, not a safeguard.
 */
export function MarketplaceOffers({ result, dict }: MarketplaceOffersProps) {
  const queries = result.searchQueries.length > 0 ? result.searchQueries : [result.product.name];
  const [selected, setSelected] = useState(queries[0] ?? "");
  const [comparison, setComparison] = useState<OfferComparisonDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = useCallback(
    (query: string) => {
      startTransition(async () => {
        setError(null);
        const outcome = await compareOffers({ productId: result.product.id, query });

        if (outcome.ok) {
          setComparison(outcome.data);
        } else {
          // The action already mapped this to a translated, safe message. The UI
          // switches on nothing here because there is nothing it can do
          // differently — every failure mode leads to "try again".
          setError(outcome.error.message);
          setComparison(null);
        }
      });
    },
    [result.product.id],
  );

  /**
   * Fires once per (product, phrase) pair.
   *
   * The ref guard is doing real work, not defending against a hypothetical:
   * React's development StrictMode mounts every component twice, and without it
   * each search would spend two fan-outs against eBay's and Rakuten's rate
   * limits. It also makes switching phrases re-run exactly once, which is what
   * a customer clicking a different chip is asking for.
   */
  const lastRun = useRef<string | null>(null);

  useEffect(() => {
    if (!selected) return;

    const key = `${result.product.id}:${selected}`;
    if (lastRun.current === key) return;

    lastRun.current = key;
    run(selected);
  }, [result.product.id, selected, run]);

  /**
   * Re-runs the current phrase. Calls `run` directly rather than clearing the
   * guard: the guard exists to stop the *effect* from firing twice, and an
   * explicit click is not the effect.
   */
  const refresh = () => run(selected);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{dict.marketplacesTitle}</CardTitle>
        <CardDescription>{dict.marketplacesDescription}</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        {queries.length > 1 ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs tracking-wider text-muted-foreground uppercase">
              {dict.marketplacesQueryLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {queries.map((query) => (
                <button
                  key={query}
                  type="button"
                  onClick={() => setSelected(query)}
                  aria-pressed={query === selected}
                  disabled={pending}
                  className={`rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-50 ${
                    query === selected
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {query}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {pending ? <OffersSkeleton label={dict.comparing} /> : null}

        {error && !pending ? (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <Button variant="outline" size="sm" onClick={refresh}>
              <RefreshCw className="size-4" aria-hidden />
              {dict.compareAgain}
            </Button>
          </div>
        ) : null}

        {comparison && !pending ? (
          <>
            <ComparisonBody comparison={comparison} dict={dict} />
            <Button variant="ghost" size="sm" className="w-fit" onClick={refresh}>
              <RefreshCw className="size-4" aria-hidden />
              {dict.compareAgain}
            </Button>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * Placeholder cards while the marketplaces answer.
 *
 * Shaped like the real cards — thumbnail, two lines, a price on the right — so
 * the layout does not jump when they arrive. The count is three rather than the
 * twelve that may land: a skeleton is a promise about shape, not about how many
 * results there will be, and rendering a full page of them would make an empty
 * comparison feel like a failure.
 */
function OffersSkeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {label}
      </p>

      {[0, 1, 2].map((row) => (
        <div key={row} className="flex gap-4 rounded-xl border border-border p-4">
          <Skeleton className="size-20 shrink-0 rounded-lg sm:size-24" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-6 w-28 shrink-0" />
        </div>
      ))}
    </div>
  );
}

function ComparisonBody({
  comparison,
  dict,
}: {
  comparison: OfferComparisonDto;
  dict: Dictionary["photoSearch"];
}) {
  if (comparison.offers.length === 0) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-4">
        <p className="text-sm font-medium">{dict.offersEmptyTitle}</p>
        <p className="text-sm text-muted-foreground">{dict.offersEmptyDescription}</p>
        <Disclosures comparison={comparison} dict={dict} />
      </div>
    );
  }

  // The cheapest badge marks the first *quotable* card, not merely the first
  // one. The list sorts unquotable offers to the bottom, so index 0 is always
  // the genuine winner when it has a total — but calling an unpriced listing
  // "cheapest" would be a claim we have not earned.
  const cheapestId = comparison.offers.find((offer) => offer.landedCost)?.id ?? null;

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {comparison.offers.map((offer) => (
          <li key={offer.id}>
            <OfferCard offer={offer} dict={dict} isCheapest={offer.id === cheapestId} />
          </li>
        ))}
      </ul>

      <Disclosures comparison={comparison} dict={dict} />
    </div>
  );
}

function OfferCard({
  offer,
  dict,
  isCheapest,
}: {
  offer: OfferDto;
  dict: Dictionary["photoSearch"];
  isCheapest: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const cost = offer.landedCost;

  return (
    <article
      className={`flex flex-col gap-3 rounded-xl border p-4 transition-colors ${
        isCheapest ? "border-primary/50 bg-primary/[0.03]" : "border-border"
      }`}
    >
      <div className="flex gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:size-24">
          {offer.thumbnailUrl ? (
            <Image
              src={offer.thumbnailUrl}
              alt=""
              fill
              sizes="96px"
              className="object-contain"
              // The listing image belongs to the marketplace and is decorative
              // here — the title next to it carries the meaning — so the alt is
              // deliberately empty rather than a duplicate of the heading.
              unoptimized
            />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span aria-hidden>{offer.flag}</span>
            <span className="text-xs text-muted-foreground">{offer.marketplaceName}</span>
            {isCheapest ? (
              <Badge variant="success" className="text-[10px]">
                {dict.offerCheapest}
              </Badge>
            ) : null}
          </div>

          <p className="line-clamp-2 text-sm font-medium">{offer.title}</p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {offer.storeName ? (
              <span className="truncate">
                {dict.offerSeller}: {offer.storeName}
              </span>
            ) : null}
            {offer.ratingAverage !== null ? (
              <span className="flex items-center gap-1">
                <Star className="size-3 fill-current" aria-hidden />
                {offer.ratingAverage.toFixed(1)}
                {offer.reviewCount ? ` (${formatNumber(offer.reviewCount)})` : ""}
              </span>
            ) : null}
            <span>
              {dict.offerListPrice}: {formatCurrency(offer.listPrice, offer.listCurrency)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1 text-right">
          {cost ? (
            <>
              <p className="text-lg font-semibold">
                {/* "from" rather than a firm price when a shipping leg was never
                    quoted — the total can only move upwards from here. */}
                {cost.hasCompleteShipping ? null : (
                  <span className="text-xs font-normal text-muted-foreground">
                    {dict.offerFrom}{" "}
                  </span>
                )}
                {formatCurrency(cost.totalMnt, "MNT")}
              </p>
              <p className="text-xs text-muted-foreground">
                {interpolate(dict.offerDeliveryEstimate, {
                  days: `${cost.transitDaysMin}–${cost.transitDaysMax} хоног`,
                })}
              </p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{dict.offerNoQuote}</p>
          )}
        </div>
      </div>

      {cost ? (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setExpanded((open) => !open)}
            aria-expanded={expanded}
            className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            {dict.offerBreakdownToggle}
            <ChevronDown
              className={`size-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
              aria-hidden
            />
          </button>

          {expanded ? <Breakdown cost={cost} dict={dict} /> : null}

          {cost.hasCompleteShipping ? null : (
            <p className="flex gap-2 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {dict.offerShippingIncomplete}
            </p>
          )}

          <Button size="sm" className="w-fit" disabled>
            {dict.offerSelect}
          </Button>
        </div>
      ) : offer.gap ? (
        <p className="flex gap-2 text-xs text-muted-foreground">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {gapMessage(offer.gap, dict)}
        </p>
      ) : null}
    </article>
  );
}

/**
 * The itemised total.
 *
 * Shown in full rather than summarised because the gap between a marketplace's
 * sticker price and the landed cost is large, and a customer who cannot see
 * where it went assumes it went to us. Duty and VAT are the state's; naming
 * them is what makes the service fee line defensible.
 */
function Breakdown({
  cost,
  dict,
}: {
  cost: NonNullable<OfferDto["landedCost"]>;
  dict: Dictionary["photoSearch"];
}) {
  const rows: Array<[string, number]> = [
    [dict.breakdown.item, cost.itemsSubtotalMnt],
    [dict.breakdown.internationalShipping, cost.internationalShippingMnt],
    [dict.breakdown.customsDuty, cost.customsDutyMnt],
    [dict.breakdown.importVat, cost.importVatMnt],
    [dict.breakdown.serviceFee, cost.serviceFeeMnt],
  ];

  return (
    <dl className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{formatCurrency(value, "MNT")}</dd>
        </div>
      ))}

      <div className="mt-1 flex justify-between gap-4 border-t border-border pt-2 font-medium">
        <dt>{dict.breakdown.total}</dt>
        <dd>{formatCurrency(cost.totalMnt, "MNT")}</dd>
      </div>

      {cost.billedByVolume ? (
        <p className="pt-1 text-muted-foreground">{dict.offerVolumetric}</p>
      ) : null}
    </dl>
  );
}

/**
 * What we did not or could not check, and how fresh the rate is.
 *
 * Kept together at the bottom and never omitted. A comparison across two
 * marketplaces looks authoritative unless it says which ten it skipped.
 */
function Disclosures({
  comparison,
  dict,
}: {
  comparison: OfferComparisonDto;
  dict: Dictionary["photoSearch"];
}) {
  const notes: string[] = [];

  if (comparison.unavailableMarketplaces.length > 0) {
    notes.push(
      interpolate(dict.offersUnavailable, {
        names: comparison.unavailableMarketplaces.join(", "),
      }),
    );
  }

  if (comparison.notSearchedMarketplaces.length > 0) {
    notes.push(
      interpolate(dict.offersNotSearched, {
        names: comparison.notSearchedMarketplaces.join(", "),
      }),
    );
  }

  notes.push(
    interpolate(dict.fxNote, {
      rate: formatNumber(Math.round(comparison.fxUsdToMnt)),
      date: formatDate(comparison.fxQuotedAt),
    }),
  );

  return (
    <div className="flex flex-col gap-1.5 border-t border-border pt-3">
      {notes.map((note) => (
        <p key={note} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {note}
        </p>
      ))}
    </div>
  );
}

function gapMessage(gap: string, dict: Dictionary["photoSearch"]): string {
  const messages: Record<string, string> = dict.offerGaps;
  return messages[gap] ?? dict.offerNoQuote;
}
