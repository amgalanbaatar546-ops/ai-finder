import { Container } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { STATS } from "@/features/marketing/content";
import type { Dictionary } from "@/i18n";

/**
 * Figures strip.
 *
 * Values are derived from configuration — the marketplace registry, the
 * source-country list, Mongolia's administrative divisions — so they stay true
 * as the product changes. Invented traction numbers are deliberately absent.
 */
export function Stats({ dict }: { dict: Dictionary["stats"] }) {
  return (
    <div className="border-y border-border bg-surface">
      <Container>
        <dl className="grid grid-cols-2 gap-y-10 py-14 sm:py-16 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <Reveal key={stat.id} delay={index * 0.06}>
              <div className="flex flex-col items-center gap-1.5 text-center">
                <dt className="sr-only">{dict[stat.id]}</dt>
                <dd data-numeric className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
                  <span className="text-gradient">{stat.value}</span>
                </dd>
                <span className="text-sm text-muted-foreground">{dict[stat.id]}</span>
              </div>
            </Reveal>
          ))}
        </dl>
      </Container>
    </div>
  );
}
