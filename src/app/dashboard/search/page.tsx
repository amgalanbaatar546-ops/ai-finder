import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";

import { Container, Section } from "@/components/shared/container";
import { routes } from "@/constants/routes";
import { PhotoSearch } from "@/features/search/components/photo-search";
import { getRequestDictionary } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guards";
import { features } from "@/lib/env";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: dict.photoSearch.metaTitle,
    description: dict.photoSearch.metaDescription,
    path: routes.photoSearch,
    noIndex: true,
  });
}

/**
 * Photo search.
 *
 * Signed-in only, because every submission is a paid model call. The guard runs
 * here as well as in the layout — a page must not depend on a parent layout for
 * its authorisation, since that coupling breaks silently the first time the
 * page is moved.
 *
 * When no AI credential is configured the form is replaced rather than left to
 * fail on submit: offering a control that cannot work, and only saying so after
 * the customer has chosen and uploaded a photo, is a worse experience than
 * saying it up front.
 */
export default async function PhotoSearchPage() {
  const [, dict] = await Promise.all([requireUser(routes.photoSearch), getRequestDictionary()]);
  const t = dict.photoSearch;

  return (
    // `default` rather than `narrow`. The page grew a price comparison, and a
    // 768px column forces a table of offers — thumbnail, title, seller, rating,
    // total — into a phone layout on a 27" monitor. The upload form alone did
    // not need the width; the results do.
    <Section className="py-10 sm:py-14">
      <Container className="flex flex-col gap-8">
        <header className="flex max-w-2xl flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">{t.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{t.description}</p>
        </header>

        {features.aiVision ? (
          <PhotoSearch dict={t} validation={dict.validation} errors={dict.errors} />
        ) : (
          <div className="flex max-w-2xl gap-3 rounded-xl border border-warning/25 bg-warning/5 p-5">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">{t.disabledTitle}</p>
              <p className="text-sm text-muted-foreground">{t.disabledDescription}</p>
            </div>
          </div>
        )}
      </Container>
    </Section>
  );
}
