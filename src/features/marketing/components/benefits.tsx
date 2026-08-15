import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { BENEFITS } from "@/features/marketing/content";
import type { Dictionary } from "@/i18n";

export function Benefits({ dict }: { dict: Dictionary["benefits"] }) {
  return (
    <Section className="relative bg-surface-muted">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={dict.eyebrow}
            title={dict.title}
            description={dict.description}
          />
        </Reveal>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          {BENEFITS.map((benefit, index) => {
            const copy = dict.items[benefit.id];

            return (
              <Reveal key={benefit.id} delay={index * 0.06}>
                <article className="flex h-full gap-5 rounded-2xl border border-border bg-card p-7 shadow-subtle transition-shadow duration-300 hover:shadow-soft">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-accent text-white shadow-glow">
                    <benefit.icon className="size-5" />
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-lg font-semibold tracking-tight">{copy.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {copy.description}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
