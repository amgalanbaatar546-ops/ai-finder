import Link from "next/link";

import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { Separator } from "@/components/ui/separator";
import { footerNav, siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface-muted">
      <Container size="wide" className="py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex flex-col gap-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              {siteConfig.description}
            </p>
            <p className="text-xs text-muted-foreground">
              Serving Ulaanbaatar and all 21 aimags of Mongolia.
            </p>
          </div>

          {footerNav.map((group) => (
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
                      {item.title}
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
            © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
          </p>
          <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
            {/* Stated plainly and prominently: we are an agent, not a retailer.
                Getting this wrong is a consumer-protection problem, not a
                copywriting one. */}
            We are a shopping assistant, not a retailer. We purchase products on your behalf from
            third-party marketplaces. Prices and availability are estimates until an order request
            is confirmed.
          </p>
        </div>
      </Container>
    </footer>
  );
}
