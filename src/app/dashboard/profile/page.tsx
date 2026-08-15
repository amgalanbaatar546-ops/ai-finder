import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Container, Section } from "@/components/shared/container";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/constants/routes";
import { PreferencesForm } from "@/features/profile/components/preferences-form";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { getRequestDictionary } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guards";
import { buildMetadata } from "@/lib/seo";
import { userRepository } from "@/repositories/user.repository";
import { formatDate } from "@/utils/format";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: dict.profile.metaTitle,
    description: dict.profile.metaDescription,
    path: routes.profile,
    noIndex: true,
  });
}

/**
 * Profile and notification preferences.
 *
 * The forms are read from the database rather than from the session. The
 * session carries only what authorisation needs — it deliberately has no phone
 * number and no notification flags — and it is refreshed at most once a day, so
 * seeding a form from it would show a customer stale values they had just
 * changed.
 */
export default async function ProfilePage() {
  const [sessionUser, dict] = await Promise.all([
    requireUser(routes.profile),
    getRequestDictionary(),
  ]);

  const [user, preferences] = await Promise.all([
    userRepository.findById(sessionUser.id),
    userRepository.findPreferences(sessionUser.id),
  ]);

  // The session outlives the row only if the account was deleted mid-request.
  // Rendering a blank form would be worse than admitting the page is gone.
  if (!user || !preferences) notFound();

  const t = dict.profile;

  return (
    <Section className="py-10 sm:py-14">
      <Container size="narrow" className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">{t.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{t.description}</p>
        </header>

        <ProfileForm
          defaults={{
            name: user.name,
            phone: user.phone,
            locale: user.locale,
            email: user.email,
          }}
          dict={t}
        />

        <PreferencesForm
          defaults={{
            notifyByEmail: preferences.notifyByEmail,
            notifyInApp: preferences.notifyInApp,
            marketingOptIn: preferences.marketingOptIn,
          }}
          dict={t}
        />

        <Card>
          <CardHeader>
            <CardTitle>{t.accountTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <dt className="text-xs tracking-wider text-muted-foreground uppercase">
                  {dict.dashboard.accountRole}
                </dt>
                <dd>
                  <Badge variant="outline">{dict.dashboard.roles[user.role]}</Badge>
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs tracking-wider text-muted-foreground uppercase">
                  {dict.dashboard.accountTier}
                </dt>
                <dd>
                  <Badge variant="soft">{dict.dashboard.tiers[user.membershipTier]}</Badge>
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs tracking-wider text-muted-foreground uppercase">
                  {t.memberSince}
                </dt>
                <dd className="text-sm">{formatDate(user.createdAt)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </Container>
    </Section>
  );
}
