"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, Sparkles, TrendingDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DURATION, EASE_OUT_QUINT } from "@/constants/motion";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/format";

/**
 * Illustrative product preview.
 *
 * This is a worked example, not live data, and it says so on the card. It
 * exists because the value proposition — "the cheapest listing is not the
 * cheapest landed cost" — is far easier to show than to describe.
 *
 * The numbers are internally consistent: the breakdown genuinely sums to the
 * total, and the winning option is genuinely the cheapest of the three once
 * shipping and duty are applied. A mock that does not add up is the fastest way
 * to lose a numerate visitor's trust.
 */

const EXAMPLE_OFFERS = [
  { store: "Marketplace A", flag: "🇺🇸", price: 1_050_000, shipping: 145_000, best: false },
  { store: "Marketplace B", flag: "🇨🇳", price: 968_000, shipping: 92_000, best: true },
  { store: "Local retail", flag: "🇲🇳", price: 1_390_000, shipping: 0, best: false },
] as const;

const EXAMPLE_BREAKDOWN = [
  { label: "Product price", value: 968_000 },
  { label: "International shipping", value: 92_000 },
  { label: "Customs duty & VAT", value: 116_160 },
  { label: "Service fee", value: 96_800 },
] as const;

const EXAMPLE_TOTAL = EXAMPLE_BREAKDOWN.reduce((sum, line) => sum + line.value, 0);
const EXAMPLE_LOCAL_PRICE = 1_390_000;
const EXAMPLE_SAVING = EXAMPLE_LOCAL_PRICE - EXAMPLE_TOTAL;

export function HeroPricePreview() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: reduceMotion ? 0 : 40, scale: reduceMotion ? 1 : 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduceMotion ? 0.01 : 0.8, delay: 0.5, ease: EASE_OUT_QUINT }}
      className="mx-auto mt-20 max-w-4xl"
    >
      <div className="overflow-hidden rounded-3xl border glass shadow-floating">
        <div className="flex items-center justify-between gap-4 border-b border-border/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="size-4 text-primary" />
            <span className="text-sm font-medium">Wireless headphones · identified from photo</span>
          </div>
          <Badge variant="outline" className="text-[10px] tracking-wider uppercase">
            Illustrative example
          </Badge>
        </div>

        <div className="grid gap-0 sm:grid-cols-[1.25fr_1fr]">
          {/* ---- Offers ---- */}
          <div className="flex flex-col gap-3 p-6">
            <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
              Worldwide comparison
            </p>

            {EXAMPLE_OFFERS.map((offer, index) => (
              <motion.div
                key={offer.store}
                initial={{ opacity: 0, x: reduceMotion ? 0 : -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: reduceMotion ? 0.01 : DURATION.base,
                  delay: 0.7 + index * 0.12,
                  ease: EASE_OUT_QUINT,
                }}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors",
                  offer.best ? "border-success/30 bg-success/5" : "border-border bg-surface/50",
                )}
              >
                <div className="flex items-center gap-3">
                  <span aria-hidden className="text-lg">
                    {offer.flag}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{offer.store}</span>
                    <span className="text-xs text-muted-foreground">
                      {offer.shipping > 0
                        ? `+ ${formatCurrency(offer.shipping, "MNT")} shipping`
                        : "No shipping"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span data-numeric className="text-sm font-semibold">
                    {formatCurrency(offer.price, "MNT")}
                  </span>
                  {offer.best ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-success text-success-foreground">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                  ) : null}
                </div>
              </motion.div>
            ))}
          </div>

          {/* ---- Landed cost ---- */}
          <div className="border-t border-border/60 bg-surface/40 p-6 sm:border-t-0 sm:border-l">
            <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
              Landed cost in Mongolia
            </p>

            <dl className="mt-4 flex flex-col gap-2.5">
              {EXAMPLE_BREAKDOWN.map((line) => (
                <div key={line.label} className="flex items-baseline justify-between gap-3">
                  <dt className="text-sm text-muted-foreground">{line.label}</dt>
                  <dd data-numeric className="text-sm">
                    {formatCurrency(line.value, "MNT")}
                  </dd>
                </div>
              ))}
            </dl>

            <Separator className="my-4" />

            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium">Total to your door</span>
              <span data-numeric className="text-xl font-semibold tracking-tight">
                {formatCurrency(EXAMPLE_TOTAL, "MNT")}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 px-3 py-2.5">
              <TrendingDown className="size-4 shrink-0 text-success" />
              <span className="text-xs font-medium text-success">
                {formatCurrency(EXAMPLE_SAVING, "MNT")} less than buying locally
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
