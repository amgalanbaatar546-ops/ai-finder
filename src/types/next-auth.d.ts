import type { Locale, MembershipTier, UserRole, UserStatus } from "@prisma/client";
import type { DefaultSession } from "next-auth";

/**
 * Session type augmentation.
 *
 * Without this, `session.user.role` is a type error and every consumer casts —
 * which is how an authorisation check ends up comparing a string to `undefined`
 * and silently passing. Declaring the shape once makes the compiler enforce it
 * everywhere.
 *
 * Two modules are augmented because Auth.js splits them: `next-auth` owns the
 * `Session` a caller receives, while the adapter's `AdapterUser` — declared in
 * `@auth/core/adapters` and re-exported by `next-auth/adapters` — is what the
 * `session` callback is handed. Augmenting only one leaves the other untyped.
 *
 * Note `isEmailVerified` rather than `emailVerified`: the adapter already
 * defines `emailVerified` as a `Date`, and redeclaring it as a boolean produces
 * an impossible intersection (`Date & boolean`). A distinct name keeps the
 * database's timestamp and the session's boolean cleanly separate.
 */
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      status: UserStatus;
      membershipTier: MembershipTier;
      isEmailVerified: boolean;
      /** Drives dictionary selection — see `src/i18n/server.ts`. */
      locale: Locale;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/adapters" {
  interface AdapterUser {
    role: UserRole;
    status: UserStatus;
    membershipTier: MembershipTier;
    locale: Locale;
  }
}

export {};
