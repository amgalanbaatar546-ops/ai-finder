"use client";

import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQ_IDS } from "@/features/marketing/content";
import type { Dictionary } from "@/i18n";

/**
 * FAQ.
 *
 * `type="single" collapsible` rather than allowing several open at once: an
 * accordion whose answers all expand pushes the page height around
 * unpredictably and makes the section hard to scan.
 *
 * The same dictionary entries feed the FAQPage structured data emitted by the
 * page, so the rich result Google shows can never drift from what a visitor
 * actually reads.
 */
export function Faq({ dict }: { dict: Dictionary["faq"] }) {
  return (
    <Section id="faq">
      <Container size="narrow">
        <Reveal>
          <SectionHeading
            eyebrow={dict.eyebrow}
            title={dict.title}
            description={dict.description}
          />
        </Reveal>

        <Reveal delay={0.08}>
          <Accordion type="single" collapsible className="mt-14 w-full">
            {FAQ_IDS.map((id) => (
              <AccordionItem key={id} value={id}>
                <AccordionTrigger>{dict.items[id].question}</AccordionTrigger>
                <AccordionContent>{dict.items[id].answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Container>
    </Section>
  );
}
