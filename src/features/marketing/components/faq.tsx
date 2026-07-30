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
import { FAQS } from "@/features/marketing/content";

/**
 * FAQ.
 *
 * `type="single" collapsible` rather than allowing several open at once: an
 * accordion whose answers all expand pushes the page height around
 * unpredictably and makes the section hard to scan.
 *
 * The same `FAQS` array feeds the FAQPage structured data emitted by the page's
 * metadata, so the rich result Google shows can never drift from what a visitor
 * actually reads.
 */
export function Faq() {
  return (
    <Section id="faq">
      <Container size="narrow">
        <Reveal>
          <SectionHeading
            eyebrow="FAQ"
            title="Questions, answered"
            description="Everything worth knowing before your first order."
          />
        </Reveal>

        <Reveal delay={0.08}>
          <Accordion type="single" collapsible className="mt-14 w-full">
            {FAQS.map((faq, index) => (
              <AccordionItem key={faq.question} value={`faq-${index}`}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent>{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Container>
    </Section>
  );
}
