import { Clock, ScanSearch, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Container, Section } from "@/components/shared/container";
import { routes } from "@/constants/routes";
import { interpolate } from "@/i18n";
import { getRequestDictionary } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guards";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: dict.dashboard.metaTitle,
    description: dict.dashboard.metaDescription,
    path: routes.dashboard,
    // A signed-in surface has no SEO value and must never be crawled.
    noIndex: true,
  });
}

/**
 * The landing surface after sign-in.
 *
 * Deliberately small. Orders, search history, the wishlist and addresses are
 * Phase 4, and a dashboard that renders empty panels for features that do not
 * exist reads as broken rather than unfinished. This page does two honest
 * things: it confirms who is signed in, and it names what is not built yet.
 *
 * It also gives `redirectTo: routes.dashboard` in the sign-in action somewhere
 * to land — without it a successful sign-in ends on a 404, which looks exactly
 * like a failed sign-in to the person who just completed one.
 */
export default async function DashboardPage() {
  const [user, dict] = await Promise.all([requireUser(routes.dashboard), getRequestDictionary()]);
  const t = dict.dashboard;

  const upcoming = [t.upcoming.wishlist, t.upcoming.addresses, t.upcoming.notifications];

  const quickActions = [
    {
      href: routes.photoSearch,
      icon: ScanSearch,
      title: t.quickActions.searchTitle,
      description: t.quickActions.searchDescription,
    },
    {
      href: routes.popular,
      icon: TrendingUp,
      title: t.quickActions.popularTitle,
      description: t.quickActions.popularDescription,
    },
  ];

  return (
    <Section className="py-12 sm:py-16">
      {/* `default` rather than `narrow`. A 768px column on a 1920px screen left
          two thirds of the display empty and squeezed a two-card grid into the
          middle, which is what made this page read as a phone layout that had
          been stretched rather than a dashboard. */}
      <Container className="flex flex-col gap-8">
        <header className="flex max-w-2xl flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
            {user.name ? interpolate(t.greeting, { name: user.name }) : t.greetingAnonymous}
          </h1>
          {/* The line stays inside `max-w-2xl` with the heading. Body text set
              across a full 1152px column is genuinely harder to read — the eye
              loses the start of the next line. */}
          <p className="text-sm leading-relaxed text-muted-foreground">
            {interpolate(t.signedInAs, { email: user.email })}
          </p>
        </header>

        {/* Actions lead, account detail supports. The split puts what somebody
            opens the dashboard to *do* in the wide column and what they open it
            to *check* beside it, instead of stacking the two and pushing the
            account card below the fold. */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="flex flex-col gap-4 lg:col-span-7 xl:col-span-8">
            <h2 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
              {t.quickActions.title}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary/40 hover:bg-muted/40"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <action.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-medium">{action.title}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">
                    {action.description}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <aside className="flex flex-col gap-6 lg:col-span-5 xl:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>{t.accountTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Three across while this card has the full width, one across
                    once it moves into the sidebar — a three-column grid inside a
                    four-twelfths column would give each field about 100px. */}
                <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs tracking-wider text-muted-foreground uppercase">
                      {t.accountEmail}
                    </dt>
                    <dd className="truncate text-sm">{user.email}</dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs tracking-wider text-muted-foreground uppercase">
                      {t.accountRole}
                    </dt>
                    <dd>
                      <Badge variant="outline">{t.roles[user.role]}</Badge>
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs tracking-wider text-muted-foreground uppercase">
                      {t.accountTier}
                    </dt>
                    <dd>
                      {/* No cast: `membershipTier` is the Prisma enum on the
                          session, so this lookup is exhaustive and a tier added
                          to the schema without a translation is a build error
                          rather than a blank badge. */}
                      <Badge variant="soft">{t.tiers[user.membershipTier]}</Badge>
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t.upcomingTitle}</CardTitle>
                <CardDescription>{t.upcomingDescription}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-3">
                  {upcoming.map((label) => (
                    <li
                      key={label}
                      className="flex items-center gap-3 text-sm text-muted-foreground"
                    >
                      <Clock className="size-4 shrink-0" aria-hidden />
                      {label}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </aside>
        </div>
      </Container>
    </Section>
  );
}
