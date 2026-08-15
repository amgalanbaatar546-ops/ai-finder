import { Quote } from "lucide-react";

import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Dictionary } from "@/i18n";

/**
 * Customer quotes.
 *
 * ⚠️  The quotes in every dictionary are illustrative placeholders, and the
 * author is rendered as "Нэр (жишээ)" so nobody can mistake them for real
 * customers. Replace them with genuine, attributable feedback before this page
 * goes live — publishing invented testimonials is deceptive advertising, not a
 * design detail. The section renders nothing when the list is empty, so the
 * honest interim state is simply to clear it.
 */
export function Testimonials({ dict }: { dict: Dictionary["testimonials"] }) {
  // Widened from the dictionary's readonly tuple so the emptiness guard is a
  // real runtime check rather than a comparison TypeScript can fold away. That
  // guard is the intended way to pull this section until real quotes exist.
  const items: ReadonlyArray<Dictionary["testimonials"]["items"][number]> = dict.items;

  if (items.length === 0) return null;

  return (
    <Section>
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={dict.eyebrow}
            title={dict.title}
            description={dict.description}
          />
        </Reveal>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {items.map((testimonial, index) => (
            <Reveal key={testimonial.quote} delay={index * 0.08}>
              <figure className="flex h-full flex-col gap-6 rounded-2xl border border-border bg-card p-8 shadow-subtle">
                <Quote className="size-6 text-primary/30" aria-hidden />

                <blockquote className="flex-1 text-[15px] leading-relaxed text-foreground">
                  {testimonial.quote}
                </blockquote>

                <figcaption className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{testimonial.initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{dict.placeholderName}</span>
                    <span className="text-xs text-muted-foreground">{testimonial.role}</span>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
