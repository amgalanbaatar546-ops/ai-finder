import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { routes } from "@/constants/routes";
import { getRequestDictionary } from "@/i18n/server";

/**
 * Authentication shell.
 *
 * Deliberately chrome-free: no navigation, no footer links, nothing competing
 * with the single action on the page. The split layout puts brand reassurance
 * on the right at desktop width and drops it entirely on mobile, where vertical
 * space belongs to the form.
 */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const dict = await getRequestDictionary();

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle dict={dict.header} />
        </div>

        <main id="main" className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </main>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          {dict.auth.legalPrefix}{" "}
          <Link href={routes.terms} className="underline underline-offset-4 hover:text-foreground">
            {dict.auth.legalTerms}
          </Link>{" "}
          {dict.auth.legalAnd}{" "}
          <Link
            href={routes.privacy}
            className="underline underline-offset-4 hover:text-foreground"
          >
            {dict.auth.legalPrivacy}
          </Link>
          {dict.auth.legalSuffix}
        </p>
      </div>

      {/* Decorative panel — hidden from assistive technology and from mobile. */}
      <div
        aria-hidden
        className="relative hidden overflow-hidden bg-linear-to-br from-primary to-accent lg:block"
      >
        <div className="pointer-events-none absolute top-1/4 -left-20 size-96 rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute right-0 -bottom-24 size-96 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex h-full flex-col justify-end gap-6 p-14">
          <p className="max-w-md text-3xl leading-[1.15] font-semibold tracking-[-0.03em] text-balance text-white">
            {dict.auth.panelHeadline}
          </p>
          <p className="max-w-md leading-relaxed text-pretty text-white/80">
            {dict.auth.panelSubline}
          </p>
        </div>
      </div>
    </div>
  );
}
