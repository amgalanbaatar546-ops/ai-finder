import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Container, Section } from "@/components/shared/container";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";

export function CtaSection() {
  return (
    <Section className="pb-24">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary to-accent px-8 py-16 text-center shadow-floating sm:px-16 sm:py-20">
            {/* Decorative light bloom, behind the content and inert. */}
            <div
              aria-hidden
              className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-white/20 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -bottom-32 size-80 rounded-full bg-white/10 blur-3xl"
            />

            <div className="relative flex flex-col items-center gap-6">
              <h2 className="max-w-2xl text-3xl leading-[1.1] font-semibold tracking-[-0.03em] text-balance text-white sm:text-4xl lg:text-5xl">
                Find what you want. At the price it should cost.
              </h2>

              <p className="max-w-xl text-base leading-relaxed text-pretty text-white/85 sm:text-lg">
                Upload your first photo and see the worldwide price in seconds. Free to search — you
                only pay when you decide to order.
              </p>

              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <Button size="xl" variant="glass" asChild className="text-white">
                  <Link href={routes.signIn}>
                    Get started free
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
