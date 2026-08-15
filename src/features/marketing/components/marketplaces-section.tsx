import { MarketplaceSlug } from "@prisma/client";

import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { MARKETPLACES } from "@/constants/marketplaces";
import type { Dictionary } from "@/i18n";

export function MarketplacesSection({ dict }: { dict: Dictionary["marketplaces"] }) {
  return (
    <Section id="marketplaces">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={dict.eyebrow}
            title={dict.title}
            description={dict.description}
          />
        </Reveal>

        <div className="mt-16 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {MARKETPLACES.map((marketplace, index) => (
            <Reveal key={marketplace.slug} delay={index * 0.03}>
              <div className="flex h-full items-center gap-3 rounded-xl border border-border bg-card px-5 py-4 shadow-subtle transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-soft">
                <span aria-hidden className="text-xl">
                  {marketplace.flag}
                </span>
                <span className="text-sm font-medium">
                  {/* Marketplace names are proper nouns and stay untranslated;
                      the one generic entry is resolved from the dictionary. */}
                  {marketplace.slug === MarketplaceSlug.MONGOLIAN_LOCAL
                    ? dict.localStores
                    : marketplace.name}
                </span>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          {/* Honest, and load-bearing: several of these marketplaces publish no
              public search API, and the sequencing depends on partner approval
              we do not control. Saying so here is better than a customer
              discovering it after signing up. */}
          <p className="mx-auto mt-10 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
            {dict.note}
          </p>
        </Reveal>
      </Container>
    </Section>
  );
}
