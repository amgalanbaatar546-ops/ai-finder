import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { routes } from "@/constants/routes";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getCurrentUser } from "@/lib/auth/guards";
import { features } from "@/lib/env";
import { buildMetadata } from "@/lib/seo";
import { safeCallbackUrl } from "@/validators/auth.schema";

export const metadata: Metadata = buildMetadata({
  title: "Sign in",
  description: "Sign in to track your order requests and saved products.",
  path: routes.signIn,
  // Auth pages carry no SEO value and should never surface in search results.
  noIndex: true,
});

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  // Middleware already bounces signed-in users, but middleware can be bypassed
  // and cannot validate a session. Checking again here is what actually
  // guarantees the behaviour.
  const user = await getCurrentUser();
  if (user) redirect(routes.dashboard);

  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl, routes.dashboard);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Welcome back</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Sign in to submit order requests, track deliveries and save products.
        </p>
      </div>

      <SignInForm
        callbackUrl={callbackUrl}
        providers={{ google: features.googleAuth, github: features.githubAuth }}
      />
    </div>
  );
}
