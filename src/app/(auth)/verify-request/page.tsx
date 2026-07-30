import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Check your email",
  path: routes.verifyRequest,
  noIndex: true,
});

/**
 * Auth.js redirects here after dispatching a magic link. It is a distinct route
 * — rather than form state — because the user may land on it in a fresh tab
 * after clicking through from their email client.
 */
export default function VerifyRequestPage() {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <MailCheck className="size-6" />
      </span>

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Check your email</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          We sent you a sign-in link. Open it on this device to continue — it expires in 10 minutes
          and can only be used once.
        </p>
      </div>

      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        <p>Not there? Check your spam folder, or request a new link.</p>
        <Button variant="outline" asChild>
          <Link href={routes.signIn}>Back to sign in</Link>
        </Button>
      </div>
    </div>
  );
}
