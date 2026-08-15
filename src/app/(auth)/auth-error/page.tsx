import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";
import { getRequestDictionary } from "@/i18n/server";
import type { Dictionary } from "@/i18n";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: dict.auth.error.metaTitle,
    path: routes.authError,
    noIndex: true,
  });
}

/**
 * Auth.js error page.
 *
 * Messages are written for the person reading them, but deliberately vague
 * about *why* an account was refused: telling an attacker "this account is
 * suspended" confirms the address exists. `Verification` and `AccessDenied` are
 * the two a real user is most likely to hit.
 */
function copyFor(dict: Dictionary["auth"]["error"], error: string | undefined) {
  switch (error) {
    case "Configuration":
      return dict.configuration;
    case "AccessDenied":
      return dict.accessDenied;
    case "Verification":
      return dict.verification;
    default:
      return dict.default;
  }
}

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ error }, dict] = await Promise.all([searchParams, getRequestDictionary()]);
  const copy = copyFor(dict.auth.error, error);

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-warning/15 text-warning">
        <AlertTriangle className="size-6" />
      </span>

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{copy.title}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{copy.description}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <Link href={routes.signIn}>{dict.common.tryAgain}</Link>
        </Button>
        <Button variant="ghost" asChild>
          <Link href={routes.home}>{dict.common.backToHome}</Link>
        </Button>
      </div>
    </div>
  );
}
