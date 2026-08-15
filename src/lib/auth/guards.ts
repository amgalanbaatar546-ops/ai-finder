import "server-only";

import { Locale, type MembershipTier, UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { cache } from "react";

import { routes } from "@/constants/routes";
import { auth } from "@/lib/auth";
import { hasPermission, isStaffRole, type PermissionValue } from "@/lib/auth/permissions";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";

/**
 * Authorisation — the real security boundary.
 *
 * Middleware cannot be one: it does not run for Server Actions, it can be
 * bypassed by any direct data-layer call, and with database sessions it cannot
 * reach Prisma from the Edge anyway. So every protected Server Component and
 * every mutating action calls a guard here, close to the data it protects.
 *
 * Two families, deliberately distinct:
 *
 *   `require*` — for Server Components. Redirects an anonymous visitor to
 *     sign-in (better UX than a 403 page) and throws for a signed-in user who
 *     lacks permission.
 *
 *   `assert*` — for Server Actions and route handlers. Always throws, because
 *     redirecting from a `fetch` produces an incomprehensible client error.
 */

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: UserRole;
  /**
   * The enum, not `string`. It selects the commission band in the landed-cost
   * engine, so a widened type here would let any string reach a fee lookup that
   * silently matches nothing — and an unpriced offer is indistinguishable from
   * a marketplace outage by the time it reaches the UI.
   */
  membershipTier: MembershipTier;
  emailVerified: boolean;
  locale: Locale;
}

/**
 * Request-scoped memoisation. A dashboard page whose layout, header and three
 * child components each need the session would otherwise issue four identical
 * session lookups; `cache` collapses them into one per request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return null;

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name ?? null,
    image: session.user.image ?? null,
    role: session.user.role,
    membershipTier: session.user.membershipTier,
    emailVerified: session.user.isEmailVerified,
    locale: session.user.locale ?? Locale.MN,
  };
});

export async function isAuthenticated(): Promise<boolean> {
  return (await getCurrentUser()) !== null;
}

// ---- Server Component guards ------------------------------------------------

/** Redirects to sign-in, preserving the destination as `callbackUrl`. */
export async function requireUser(callbackUrl?: string): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) {
    const target = callbackUrl
      ? `${routes.signIn}?callbackUrl=${encodeURIComponent(callbackUrl)}`
      : routes.signIn;
    redirect(target);
  }

  return user;
}

export async function requireRole(role: UserRole, callbackUrl?: string): Promise<SessionUser> {
  const user = await requireUser(callbackUrl);

  const satisfied =
    role === UserRole.ADMIN
      ? user.role === UserRole.ADMIN
      : role === UserRole.STAFF
        ? isStaffRole(user.role)
        : true;

  if (!satisfied) throw new ForbiddenError();

  return user;
}

/** Guards the `/admin` shell — STAFF and ADMIN both qualify. */
export async function requireStaff(callbackUrl?: string): Promise<SessionUser> {
  return requireRole(UserRole.STAFF, callbackUrl);
}

export async function requireAdmin(callbackUrl?: string): Promise<SessionUser> {
  return requireRole(UserRole.ADMIN, callbackUrl);
}

export async function requirePermission(
  permission: PermissionValue,
  callbackUrl?: string,
): Promise<SessionUser> {
  const user = await requireUser(callbackUrl);
  if (!hasPermission(user.role, permission)) throw new ForbiddenError();
  return user;
}

// ---- Server Action / route handler guards -----------------------------------

export async function assertUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export async function assertPermission(permission: PermissionValue): Promise<SessionUser> {
  const user = await assertUser();
  if (!hasPermission(user.role, permission)) throw new ForbiddenError();
  return user;
}

/**
 * Ownership check for customer-scoped resources. Staff bypass it — they must be
 * able to act on any order — which is exactly the kind of rule that has to live
 * in one function rather than being re-derived at each call site.
 */
export function assertOwnership(user: SessionUser, ownerId: string): void {
  if (user.id === ownerId) return;
  if (isStaffRole(user.role)) return;
  throw new ForbiddenError();
}
