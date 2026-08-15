"use client";

import { AlertTriangle, Check, Copy } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MarketplaceOffers } from "@/features/search/components/marketplace-offers";
import type { Dictionary } from "@/i18n";
import { LOW_CONFIDENCE_THRESHOLD, type SearchResultDto } from "@/types/dto/search.dto";
import { formatCurrency, formatPercent } from "@/utils/format";

export interface SearchResultProps {
  result: SearchResultDto;
  dict: Dictionary["photoSearch"];
  /**
   * The photo that produced this identification, kept on screen beside it.
   *
   * A blob URL owned by `PhotoSearch`, which is why this is a prop rather than
   * something fetched here — the bytes never left the browser, and the URL is
   * revoked when the selection changes.
   */
  photo?: { url: string; name: string } | null;
}

/**
 * The identification, as the customer sees it.
 *
 * Confidence is shown rather than hidden, and a low score gets a warning
 * instead of quiet presentation. Acting on a wrong identification here means
 * buying the wrong item overseas and paying international shipping to discover
 * it — the asymmetry is severe enough that under-claiming is the only
 * defensible default.
 */
export function SearchResult({ result, dict, photo = null }: SearchResultProps) {
  const { product } = result;
  const isLowConfidence = result.confidence < LOW_CONFIDENCE_THRESHOLD;

  const facts: Array<{ label: string; value: string }> = [];
  const push = (label: string, value: string | null) => {
    if (value) facts.push({ label, value });
  };

  push(dict.fields.brand, product.brand);
  push(dict.fields.model, product.model);
  push(dict.fields.category, product.category);
  push(dict.fields.color, product.color);
  push(dict.fields.size, product.size);
  push(dict.fields.material, product.material);
  push(dict.fields.condition, dict.conditions[product.condition]);
  push(dict.fields.gtin, product.gtin);
  push(dict.fields.hsCode, product.hsCode);
  push(
    dict.fields.estimatedPrice,
    product.estimatedRetailPriceUsd === null
      ? null
      : formatCurrency(product.estimatedRetailPriceUsd, "USD"),
  );
  push(dict.fields.weight, product.weightKg === null ? null : `${product.weightKg} кг`);
  push(
    dict.fields.dimensions,
    product.dimensionsCm
      ? `${product.dimensionsCm.length} × ${product.dimensionsCm.width} × ${product.dimensionsCm.height} см`
      : null,
  );

  return (
    <div className="flex flex-col gap-6">
      {isLowConfidence ? (
        <div className="flex gap-3 rounded-xl border border-warning/25 bg-warning/5 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">{dict.lowConfidenceTitle}</p>
            <p className="text-sm text-muted-foreground">{dict.lowConfidenceDescription}</p>
          </div>
        </div>
      ) : null}

      {/*
        Two columns from `lg`, and the split is by importance rather than by
        size: what the customer came for is the price, so the comparison takes
        the wide column. The identification is context — enough to confirm we
        found the right object — and sits beside it instead of pushing it below
        the fold.

        Deliberately not sticky. The left column carries the photo, a dozen
        facts and a specifications list; pinning a column taller than the
        viewport makes its bottom unreachable, which is a worse bug than the
        scrolling it would save.
      */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5 xl:col-span-4">
          {photo ? (
            <Card className="overflow-hidden">
              {/* Not `next/image`: a blob URL created moments ago in this
                  browser has nothing for the optimiser to fetch. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={photo.name}
                className="max-h-72 w-full bg-muted/30 object-contain"
              />
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <CardTitle className="text-xl">{product.name}</CardTitle>
                  {product.description ? (
                    <CardDescription>{product.description}</CardDescription>
                  ) : null}
                </div>
                <Badge variant={isLowConfidence ? "warning" : "success"}>
                  {dict.confidenceLabel}: {formatPercent(result.confidence)}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-6">
              {/* This grid used to go to three columns at `lg`, which was right
                  when it had the full page width. In a five-twelfths column it
                  drops back to one — at 1024px each cell would be under 200px
                  and labels like "ГАДААДЫН ЖИШИГ ҮНЭ" wrap onto two lines — and
                  regains the second column at `xl`, where there is room. */}
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {facts.map((fact) => (
                  <div key={fact.label} className="flex flex-col gap-1">
                    <dt className="text-xs tracking-wider text-muted-foreground uppercase">
                      {fact.label}
                    </dt>
                    <dd className="text-sm">{fact.value}</dd>
                  </div>
                ))}
              </dl>

              {Object.keys(product.specifications).length > 0 ? (
                <section className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold">{dict.specificationsTitle}</h3>
                  <dl className="grid gap-2">
                    {Object.entries(product.specifications).map(([key, value]) => (
                      <div key={key} className="flex gap-2 text-sm">
                        <dt className="text-muted-foreground">{key}:</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ) : null}
            </CardContent>
          </Card>

          {result.searchQueries.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{dict.queriesTitle}</CardTitle>
                <CardDescription>{dict.queriesDescription}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-2">
                  {result.searchQueries.map((query) => (
                    <li key={query}>
                      <CopyRow value={query} copyLabel={dict.copy} copiedLabel={dict.copied} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="lg:col-span-7 xl:col-span-8">
          <MarketplaceOffers result={result} dict={dict} />
        </div>
      </div>
    </div>
  );
}

function CopyRow({
  value,
  copyLabel,
  copiedLabel,
}: {
  value: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
      <code className="flex-1 truncate font-mono text-sm">{value}</code>
      <Button
        variant="ghost"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? copiedLabel : copyLabel}
      </Button>
    </div>
  );
}
