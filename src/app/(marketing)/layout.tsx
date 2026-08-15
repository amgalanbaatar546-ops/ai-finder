import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getRequestDictionary } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { isStaffRole } from "@/lib/auth/permissions";

/**
 * Public marketing shell.
 *
 * The session lookup happens here, in a Server Component, and only the four
 * fields the header actually renders are passed down. Handing the whole session
 * object to a client component would ship the user's role and status to the
 * browser for no reason — and role is an authorisation input, not display data.
 */
export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const [user, dict] = await Promise.all([getCurrentUser(), getRequestDictionary()]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        dict={{
          nav: dict.nav,
          header: dict.header,
          userMenu: dict.userMenu,
          signIn: dict.common.signIn,
          getStarted: dict.common.getStarted,
        }}
        user={
          user
            ? {
                name: user.name,
                email: user.email,
                image: user.image,
                isStaff: isStaffRole(user.role),
              }
            : null
        }
      />

      <main id="main" className="flex-1">
        {children}
      </main>

      <SiteFooter dict={dict} />
    </div>
  );
}
