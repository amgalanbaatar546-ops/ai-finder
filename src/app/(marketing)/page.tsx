import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { Benefits } from "@/features/marketing/components/benefits";
import { CtaSection } from "@/features/marketing/components/cta-section";
import { Faq } from "@/features/marketing/components/faq";
import { Hero } from "@/features/marketing/components/hero";
import { HowItWorks } from "@/features/marketing/components/how-it-works";
import { MarketplacesSection } from "@/features/marketing/components/marketplaces-section";
import { PricingSection } from "@/features/marketing/components/pricing-section";
import { Stats } from "@/features/marketing/components/stats";
import { Testimonials } from "@/features/marketing/components/testimonials";
import { buildMetadata, faqJsonLd, jsonLdScript } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: `${siteConfig.name} — ${siteConfig.tagline}`,
  description: siteConfig.description,
  path: "/",
});

/**
 * Landing page.
 *
 * Every section here is a static Server Component — none of them reads
 * `headers()`, `cookies()` or the database, so the page contributes no
 * per-request work and ships only the small amount of JavaScript the animated
 * sections need.
 *
 * The *route* is nonetheless server-rendered on demand, because the marketing
 * layout reads the session to personalise the header, and a dynamic layout
 * makes its whole segment dynamic. That is a conscious trade — a header that
 * shows the wrong state to a signed-in visitor is worse than a served render —
 * and it is cheap: one indexed session lookup on a pooled connection.
 *
 * Partial Prerendering is the proper fix and is on the Phase 5 list: it lets
 * this static shell be served from the CDN while the header's session streams
 * in. It is deliberately not enabled yet, as it requires a canary release of
 * Next.js that does not belong in a production dependency tree.
 */
export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(faqJsonLd()) }}
      />

      <Hero />
      <Stats />
      <HowItWorks />
      <Benefits />
      <MarketplacesSection />
      <PricingSection />
      <Testimonials />
      <Faq />
      <CtaSection />
    </>
  );
}
