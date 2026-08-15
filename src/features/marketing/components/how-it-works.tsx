import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { HOW_IT_WORKS } from "@/features/marketing/content";
import type { Dictionary } from "@/i18n";

/**
 * Six-step explainer.
 *
 * A Server Component: the content is static, so none of it reaches the browser
 * as JavaScript. Only the `Reveal` wrappers are client components, and they
 * wrap already-rendered server output — the pattern that keeps a marketing
 * page's bundle near zero while still allowing motion.
 */
export function HowItWorks({ dict }: { dict: Dictionary["howItWorks"] }) {
  return (
    <Section id="how-it-works" className="relative">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={dict.eyebrow}
            title={dict.title}
            description={dict.description}
          />
        </Reveal>

        <ol className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {HOW_IT_WORKS.map((step, index) => {
            const copy = dict.steps[step.id];

            return (
              <Reveal key={step.id} delay={index * 0.06}>
                <li className="group relative flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-7 shadow-subtle transition-all duration-300 ease-[var(--ease-out-quint)] hover:-translate-y-1 hover:border-primary/25 hover:shadow-lifted">
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-110">
                      <step.icon className="size-5" />
                    </span>
                    <span
                      data-numeric
                      aria-hidden
                      className="text-4xl font-semibold tracking-tight text-muted-foreground/15"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <h3 className="text-lg font-semibold tracking-tight">{copy.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {copy.description}
                    </p>
                  </div>
                </li>
              </Reveal>
            );
          })}
        </ol>
      </Container>
    </Section>
  );
}
