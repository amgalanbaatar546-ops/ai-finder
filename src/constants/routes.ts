/**
 * Every internal path in one place.
 *
 * Hard-coded route strings are the single most common source of dead links
 * after a restructure. Centralising them means a moved page is one edit, and
 * the middleware matchers below cannot drift out of sync with the pages they
 * are meant to protect.
 */
export const routes = {
  home: "/",
  search: "/search",
  product: (slug: string) => `/products/${slug}`,

  signIn: "/sign-in",
  verifyRequest: "/verify-request",
  authError: "/auth-error",

  dashboard: "/dashboard",
  /** Photo search. Lives under /dashboard because it costs money per call and
   *  therefore requires a session; `routes.search` stays reserved for the
   *  public, text-based search that Phase 3 adds. */
  photoSearch: "/dashboard/search",
  popular: "/dashboard/popular",
  orders: "/dashboard/orders",
  order: (orderNumber: string) => `/dashboard/orders/${orderNumber}`,
  searchHistory: "/dashboard/history",
  wishlist: "/dashboard/wishlist",
  notifications: "/dashboard/notifications",
  addresses: "/dashboard/addresses",
  profile: "/dashboard/profile",
  settings: "/dashboard/settings",

  admin: "/admin",
  adminOrders: "/admin/orders",
  adminUsers: "/admin/users",
  adminAnalytics: "/admin/analytics",
  adminSettings: "/admin/settings",

  terms: "/legal/terms",
  privacy: "/legal/privacy",
} as const;

/** Prefixes that require an authenticated session. */
export const PROTECTED_PREFIXES = ["/dashboard", "/admin"] as const;

/** Prefixes that additionally require STAFF or ADMIN. */
export const STAFF_PREFIXES = ["/admin"] as const;

/** Routes a signed-in user should be bounced away from. */
export const AUTH_ROUTES = [routes.signIn, routes.verifyRequest] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isStaffPath(pathname: string): boolean {
  return STAFF_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isAuthPath(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname === route);
}
