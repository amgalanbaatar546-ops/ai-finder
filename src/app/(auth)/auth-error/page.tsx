import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";
import { siteConfig } from "@/config/site";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Sign-in problem",
  path: routes.authError,
  noIndex: true,
});

/**
 * Auth.js error page.
 *
 * Messages are written for the person reading them, but deliberately vague
 * about *why* an account was refused: telling an attacker "this account is
 * suspended" confirms the address exists. `Verification` and `AccessDenied` are
 * the two a real user is most likely to hit.
 */
const ERROR_COPY: Record<string, { title: string; description: string }> = {
  Configuration: {
    title: "Sign-in is temporarily unavailable",
    description:
      "Something is misconfigured on our side. Our team has been notified — please try again shortly.",
  },
  AccessDenied: {
    title: "We can't sign you in",
    description: `This account can't access ${siteConfig.name} right now. If you believe this is a mistake, contact support and we'll look into it.`,
  },
  Verification: {
    title: "That link has expired",
    description:
      "Sign-in links expire after 10 minutes and can only be used once. Request a new one to continue.",
  },
  Default: {
    title: "Something went wrong",
    description: "We couldn't complete your sign-in. Please try again.",
  },
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const copy = (error && ERROR_COPY[error]) || ERROR_COPY.Default!;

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
          <Link href={routes.signIn}>Try again</Link>
        </Button>
        <Button variant="ghost" asChild>
          <Link href={routes.home}>Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
