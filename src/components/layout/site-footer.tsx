import Link from "next/link";

import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { Separator } from "@/components/ui/separator";
import { siteConfig } from "@/config/site";
import { routes } from "@/constants/routes";
import type { Dictionary } from "@/i18n";

/**
 * Site footer.
 *
 * The link groups are assembled here rather than in `config/site.ts` so every
 * label is a direct, statically-checked dictionary access. A renamed or missing
 * translation key is then a build error instead of an empty footer link.
 */
export function SiteFooter({ dict }: { dict: Dictionary }) {
  const groups = dict.footer.groups;

  const navigation = [
    {
      title: groups.product.title,
      items: [
        { label: groups.product.howItWorks, href: "/#how-it-works" },
        { label: groups.product.marketplaces, href: "/#marketplaces" },
        { label: groups.product.pricing, href: "/#pricing" },
        { label: groups.product.trackOrder, href: routes.orders },
      ],
    },
    {
      title: groups.company.title,
      items: [
        { label: groups.company.about, href: "/about" },
        { label: groups.company.contact, href: "/contact" },
        { label: groups.company.careers, href: "/careers" },
      ],
    },
    {
      title: groups.legal.title,
      items: [
        { label: groups.legal.terms, href: routes.terms },
        { label: groups.legal.privacy, href: routes.privacy },
        { label: groups.legal.customs, href: "/legal/customs" },
        { label: groups.legal.refunds, href: "/legal/refunds" },
      ],
    },
  ];

  return (
    <footer className="border-t border-border bg-surface-muted">
      <Container size="wide" className="py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex flex-col gap-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              {dict.meta.description}
            </p>
            <p className="text-xs text-muted-foreground">{dict.footer.tagline}</p>
          </div>

          {navigation.map((group) => (
            <nav key={group.title} aria-label={group.title} className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold tracking-[0.12em] text-foreground uppercase">
                {group.title}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <Separator className="my-10" />

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} {siteConfig.name}. {dict.footer.rightsReserved}
          </p>
          <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
            {/* Stated plainly and prominently: we are an agent, not a retailer.
                Getting this wrong is a consumer-protection problem, not a
                copywriting one. */}
            {dict.footer.disclaimer}
          </p>
        </div>
      </Container>
    </footer>
  );
}
