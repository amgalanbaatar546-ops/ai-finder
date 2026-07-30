import { Check } from "lucide-react";

import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";

/**
 * Fee transparency.
 *
 * This section exists because the single biggest objection to a buying-agent
 * service is "what will you actually charge me?". The membership tiers mirror
 * the `ServiceFeeTier` table, which is the runtime source of truth — an admin
 * changing a rate there must also update this copy, and that coupling is noted
 * so it is not discovered by a customer instead.
 */
const TIERS = [
  {
    name: "Free",
    fee: "8%",
    description: "For occasional purchases.",
    features: [
      "Unlimited photo searches",
      "Worldwide price comparison",
      "Full landed-cost breakdown",
      "Order tracking to your door",
    ],
    highlighted: false,
  },
  {
    name: "Plus",
    fee: "5%",
    description: "For regular shoppers.",
    features: [
      "Everything in Free",
      "Lower service fee on every order",
      "Priority request review",
      "Price-drop and restock alerts",
    ],
    highlighted: true,
  },
  {
    name: "Pro",
    fee: "3%",
    description: "For businesses and resellers.",
    features: [
      "Everything in Plus",
      "Lowest service fee",
      "Bulk order requests",
      "Dedicated sourcing support",
    ],
    highlighted: false,
  },
] as const;

export function PricingSection() {
  return (
    <Section id="pricing" className="bg-surface-muted">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Pricing"
            title="You only pay when you order"
            description="Searching and comparing is free. Our service fee is a percentage of the product price, shown in full before you submit a request — never added afterwards."
          />
        </Reveal>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {TIERS.map((tier, index) => (
            <Reveal key={tier.name} delay={index * 0.08}>
              <div
                className={[
                  "relative flex h-full flex-col gap-6 rounded-2xl border p-8 transition-all duration-300",
                  tier.highlighted
                    ? "border-primary/40 bg-card shadow-lifted lg:-translate-y-3"
                    : "border-border bg-card shadow-subtle hover:shadow-soft",
                ].join(" ")}
              >
                {tier.highlighted ? (
                  <Badge className="absolute -top-3 left-8">Most popular</Badge>
                ) : null}

                <div className="flex flex-col gap-2">
                  <h3 className="text-lg font-semibold tracking-tight">{tier.name}</h3>
                  <div className="flex items-baseline gap-1.5">
                    <span data-numeric className="text-4xl font-semibold tracking-[-0.03em]">
                      {tier.fee}
                    </span>
                    <span className="text-sm text-muted-foreground">service fee</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{tier.description}</p>
                </div>

                <ul className="flex flex-1 flex-col gap-3">
                  {tier.features.map((feature) => (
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
          ))}
        </div>

        <Reveal delay={0.1}>
          <p className="mx-auto mt-10 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
            Shipping, customs duty and import VAT are passed through at cost and itemised
            separately. We do not mark them up.
          </p>
        </Reveal>
      </Container>
    </Section>
  );
}
