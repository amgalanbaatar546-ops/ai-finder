/**
 * Browser-safe environment.
 *
 * Every value here is inlined by the Next.js compiler at build time, which is
 * why each variable must be referenced as a full literal `process.env.NEXT_PUBLIC_X`
 * expression — destructuring or dynamic indexing defeats the substitution and
 * yields `undefined` in the browser.
 *
 * Server-only secrets live in `./env.ts`, which is marked `server-only` and
 * will fail the build if it is ever imported from a client component.
 */

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const clientEnv = {
  APP_URL: appUrl.replace(/\/$/, ""),
  IS_PRODUCTION: process.env.NODE_ENV === "production",
} as const;

export type ClientEnv = typeof clientEnv;
