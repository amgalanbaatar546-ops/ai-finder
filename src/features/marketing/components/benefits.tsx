import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { BENEFITS } from "@/features/marketing/content";

export function Benefits() {
  return (
    <Section className="relative bg-surface-muted">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Why us"
            title="Global shopping without the friction"
            description="The obstacles that make buying from abroad hard in Mongolia are exactly the ones we take on."
          />
        </Reveal>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          {BENEFITS.map((benefit, index) => (
            <Reveal key={benefit.title} delay={index * 0.06}>
              <article className="flex h-full gap-5 rounded-2xl border border-border bg-card p-7 shadow-subtle transition-shadow duration-300 hover:shadow-soft">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-glow">
                  <benefit.icon className="size-5" />
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className="text-lg font-semibold tracking-tight">{benefit.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {benefit.description}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
