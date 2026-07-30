import NextAuth from "next-auth";

import { authConfig } from "@/lib/auth/config";

/**
 * The single Auth.js instance.
 *
 * Everything auth-related is imported from here — `auth()` in Server
 * Components, `handlers` in the route handler, `signIn`/`signOut` in Server
 * Actions. Constructing NextAuth twice would produce two independent adapters
 * and a subtly broken session.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

export type { Session } from "next-auth";
