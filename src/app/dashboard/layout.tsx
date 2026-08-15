import type { ReactNode } from "react";

import { DashboardNav } from "@/components/layout/dashboard-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { routes } from "@/constants/routes";
import { getRequestDictionary } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guards";
import { isStaffRole } from "@/lib/auth/permissions";

/**
 * Authenticated shell.
 *
 * `requireUser` here is the real boundary, not the cookie check in
 * `src/middleware.ts` — middleware cannot validate a database session from the
 * Edge, and a forged cookie value passes it trivially. The guard runs on every
 * request to every page under this layout and redirects an anonymous visitor to
 * sign-in with the destination preserved, so a shared link still lands where it
 * was meant to after signing in.
 *
 * The lookup is not duplicated work: `getCurrentUser` is wrapped in React
 * `cache()`, so this layout and the page below it share one session query.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const [user, dict] = await Promise.all([requireUser(routes.dashboard), getRequestDictionary()]);

  return (
    // `pt-16` pays for the header: `SiteHeader` is `fixed`, so it takes up no
    // space in the flow and anything at the top of the page renders underneath
    // it. The marketing shell pays the same debt inside its hero (`pt-32`).
    <div className="flex min-h-screen flex-col pt-16">
      <SiteHeader
        variant="app"
        dict={{
          nav: dict.nav,
          header: dict.header,
          userMenu: dict.userMenu,
          signIn: dict.common.signIn,
          getStarted: dict.common.getStarted,
        }}
        // Only the four fields the header renders cross the boundary. Handing
        // the whole session to a client component would ship the user's role
        // and status to the browser, and role is an authorisation input rather
        // than display data.
        user={{
          name: user.name,
          email: user.email,
          image: user.image,
          isStaff: isStaffRole(user.role),
        }}
      />

      <DashboardNav dict={dict.dashboard.nav} />

      <main id="main" className="flex-1">
        {children}
      </main>

      <SiteFooter dict={dict} />
    </div>
  );
}
