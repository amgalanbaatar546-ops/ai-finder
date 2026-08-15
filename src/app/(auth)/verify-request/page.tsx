import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";
import { getRequestDictionary } from "@/i18n/server";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();

  return buildMetadata({
    title: dict.auth.verifyRequest.metaTitle,
    path: routes.verifyRequest,
    noIndex: true,
  });
}

/**
 * Auth.js redirects here after dispatching a magic link. It is a distinct route
 * — rather than form state — because the user may land on it in a fresh tab
 * after clicking through from their email client.
 */
export default async function VerifyRequestPage() {
  const dict = await getRequestDictionary();
  const copy = dict.auth.verifyRequest;

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <MailCheck className="size-6" />
      </span>

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{copy.title}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{copy.description}</p>
      </div>

      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        <p>{copy.spamHint}</p>
        <Button variant="outline" asChild>
          <Link href={routes.signIn}>{copy.backToSignIn}</Link>
        </Button>
      </div>
    </div>
  );
}
