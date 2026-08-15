import type { Metadata } from "next";

import { Benefits } from "@/features/marketing/components/benefits";
import { CtaSection } from "@/features/marketing/components/cta-section";
import { Faq } from "@/features/marketing/components/faq";
import { Hero } from "@/features/marketing/components/hero";
import { HowItWorks } from "@/features/marketing/components/how-it-works";
import { MarketplacesSection } from "@/features/marketing/components/marketplaces-section";
import { PricingSection } from "@/features/marketing/components/pricing-section";
import { Stats } from "@/features/marketing/components/stats";
import { Testimonials } from "@/features/marketing/components/testimonials";
import { getRequestDictionary } from "@/i18n/server";
import { buildMetadata, faqJsonLd, jsonLdScript } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: `${dict.meta.name} — ${dict.meta.tagline}`,
    description: dict.meta.description,
    path: "/",
  });
}

/**
 * Landing page.
 *
 * Each section receives only the dictionary slice it renders, rather than the
 * whole dictionary. For the client components (`Hero`, `Faq`) that difference
 * is real: props to a client component are serialised into the RSC payload, so
 * passing the entire dictionary would ship every string on the site — including
 * the admin and email copy — to every visitor's browser.
 *
 * The *route* is server-rendered on demand because the marketing layout reads
 * the session to personalise the header, and a dynamic layout makes its whole
 * segment dynamic. That is a conscious trade — a header showing the wrong state
 * to a signed-in visitor is worse than a served render — and it costs one
 * indexed session lookup on a pooled connection. Partial Prerendering is the
 * proper fix and is on the Phase 5 list; it currently requires a canary release
 * of Next.js that does not belong in a production dependency tree.
 */
export default async function LandingPage() {
  const dict = await getRequestDictionary();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(faqJsonLd(dict)) }}
      />

      <Hero
        dict={dict.hero}
        preview={dict.preview}
        marketplaceLocalLabel={dict.marketplaces.localStores}
      />
      <Stats dict={dict.stats} />
      <HowItWorks dict={dict.howItWorks} />
      <Benefits dict={dict.benefits} />
      <MarketplacesSection dict={dict.marketplaces} />
      <PricingSection dict={dict.pricing} />
      <Testimonials dict={dict.testimonials} />
      <Faq dict={dict.faq} />
      <CtaSection dict={dict.cta} ctaLabel={dict.common.getStartedFree} />
    </>
  );
}
