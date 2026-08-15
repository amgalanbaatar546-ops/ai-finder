import { Check } from "lucide-react";

import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";
import { PRICING_TIERS } from "@/features/marketing/content";
import type { Dictionary } from "@/i18n";

/**
 * Fee transparency.
 *
 * This section exists because the biggest objection to a buying-agent service
 * is "what will you actually charge me?". The percentages come from
 * `PRICING_TIERS`, which mirrors the `ServiceFeeTier` table seeded into the
 * database — that table is the runtime source of truth, and the coupling is
 * documented there so a rate change is not discovered by a customer.
 */
export function PricingSection({ dict }: { dict: Dictionary["pricing"] }) {
  return (
    <Section id="pricing" className="bg-surface-muted">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={dict.eyebrow}
            title={dict.title}
            description={dict.description}
          />
        </Reveal>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {PRICING_TIERS.map((tier, index) => {
            const copy = dict.tiers[tier.id];

            return (
              <Reveal key={tier.id} delay={index * 0.08}>
                <div
                  className={[
                    "relative flex h-full flex-col gap-6 rounded-2xl border p-8 transition-all duration-300",
                    tier.highlighted
                      ? "border-primary/40 bg-card shadow-lifted lg:-translate-y-3"
                      : "border-border bg-card shadow-subtle hover:shadow-soft",
                  ].join(" ")}
                >
                  {tier.highlighted ? (
                    <Badge className="absolute -top-3 left-8">{dict.mostPopular}</Badge>
                  ) : null}

                  <div className="flex flex-col gap-2">
                    <h3 className="text-lg font-semibold tracking-tight">{copy.name}</h3>
                    <div className="flex items-baseline gap-1.5">
                      <span data-numeric className="text-4xl font-semibold tracking-[-0.03em]">
                        {tier.fee}
                      </span>
                      <span className="text-sm text-muted-foreground">{dict.serviceFeeLabel}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{copy.description}</p>
                  </div>

                  <ul className="flex flex-1 flex-col gap-3">
                    {copy.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                          <Check className="size-2.5" strokeWidth={3.5} />
                        </span>
                        <span className="leading-relaxed text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <p className="mx-auto mt-10 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
            {dict.note}
          </p>
        </Reveal>
      </Container>
    </Section>
  );
}
