import { Quote } from "lucide-react";

import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TESTIMONIALS } from "@/features/marketing/content";

/**
 * Customer quotes.
 *
 * ⚠️  The quotes in `TESTIMONIALS` are illustrative placeholders. Replace them
 * with real, attributable customer feedback before this page goes live —
 * publishing invented testimonials is deceptive advertising, not a design
 * detail. The section renders nothing at all when the list is empty, so the
 * honest interim state is simply to clear the array.
 */
export function Testimonials() {
  if (TESTIMONIALS.length === 0) return null;

  return (
    <Section>
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Customers"
            title="Built for how Mongolia actually shops"
            description="From Ulaanbaatar apartments to workshops in Erdenet — one request, delivered."
          />
        </Reveal>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((testimonial, index) => (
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
                    <span className="text-sm font-medium">{testimonial.author}</span>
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
