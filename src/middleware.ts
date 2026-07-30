import { NextResponse, type NextRequest } from "next/server";

import { isAuthPath, isProtectedPath, routes } from "@/constants/routes";

/**
 * Edge middleware.
 *
 * What this is NOT
 * ----------------
 * It is not the authorisation boundary. It performs a cookie *presence* check
 * to redirect anonymous visitors before a protected page renders — a UX
 * optimisation that saves a wasted round trip. It does not and cannot validate
 * the session, because validation means a database lookup and Prisma does not
 * run on the Edge.
 *
 * Treating this file as security would be a serious mistake: middleware does
 * not run for Server Actions, and a forged cookie value passes the check below
 * trivially. Real enforcement lives in `src/lib/auth/guards.ts`, next to the
 * data, where every protected page and every mutation calls it.
 *
 * What it does do
 * ---------------
 *   • Redirects anonymous visitors away from `/dashboard` and `/admin`,
 *     preserving where they were going.
 *   • Redirects signed-in users away from the sign-in page.
 *   • Stamps a request id on every request so a browser error can be traced to
 *     the exact server log line.
 */

/** Auth.js cookie names. The `__Secure-` prefix is used over HTTPS. */
const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"] as const;

function hasSessionCookie(request: NextRequest): boolean {
  return SESSION_COOKIES.some((name) => Boolean(request.cookies.get(name)?.value));
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = hasSessionCookie(request);

  if (isProtectedPath(pathname) && !signedIn) {
    const signInUrl = new URL(routes.signIn, request.url);
    signInUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  if (isAuthPath(pathname) && signedIn) {
    return NextResponse.redirect(new URL(routes.dashboard, request.url));
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);
  // Server Components cannot read their own pathname; this is the supported way
  // to make it available for canonical URLs and active-nav highlighting.
  requestHeaders.set("x-pathname", pathname);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  /**
   * Skips static assets and the auth endpoints. Running middleware on
   * `/api/auth/*` would be pointless work on the hottest auth path, and running
   * it on `_next/static` would tax every JS chunk.
   */
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml)$).*)",
  ],
};
