import { PrismaAdapter } from "@auth/prisma-adapter";
import { UserStatus } from "@prisma/client";
import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";

import { MagicLinkEmail } from "@/emails/magic-link-email";
import { mn } from "@/i18n/dictionaries/mn";
import { routes } from "@/constants/routes";
import { hashIp } from "@/lib/crypto";
import { sendEmail } from "@/lib/email/client";
import { env, features, isProduction } from "@/lib/env";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

/**
 * Auth.js configuration.
 *
 * Session strategy: database, not JWT
 * -----------------------------------
 * A JWT cannot be revoked. This platform lets staff spend real money on a
 * customer's behalf, so "suspend this account, right now" has to be true the
 * moment the button is pressed — not up to 30 days later when the token
 * happens to expire. The cost is one indexed lookup per request against a
 * pooled Neon connection, which is a rounding error next to the AI and
 * marketplace calls on the same page.
 *
 * The consequence is that `auth()` requires Prisma, and Prisma cannot run on
 * the Edge. Route protection therefore does NOT live in middleware. See
 * `src/middleware.ts` for what middleware does instead, and `./guards.ts` for
 * where authorisation is actually enforced.
 */

const MAGIC_LINK_TTL_MINUTES = 10;

function buildProviders(): NextAuthConfig["providers"] {
  const providers: NextAuthConfig["providers"] = [];

  if (features.googleAuth) {
    providers.push(
      Google({
        clientId: env.AUTH_GOOGLE_ID!,
        clientSecret: env.AUTH_GOOGLE_SECRET!,
        // Google is the only provider here that verifies an address for us, so
        // trust it to link an existing account with the same email. GitHub is
        // deliberately not marked trusted — its email can be unverified.
        allowDangerousEmailAccountLinking: true,
      }),
    );
  }

  if (features.githubAuth) {
    providers.push(
      GitHub({
        clientId: env.AUTH_GITHUB_ID!,
        clientSecret: env.AUTH_GITHUB_SECRET!,
      }),
    );
  }

  // Email sign-in stays available even without a Resend key: in development the
  // transport logs the link to the console, which keeps the flow testable.
  providers.push(
    Resend({
      apiKey: env.RESEND_API_KEY ?? "development-no-key",
      from: env.EMAIL_FROM,
      maxAge: MAGIC_LINK_TTL_MINUTES * 60,
      async sendVerificationRequest({ identifier, url }) {
        // Without a Resend key the transport only records that a message was
        // dropped — it never sees the link, and should not, since it carries
        // every email in the product. Printing the sign-in URL is a deliberate
        // development affordance, and the one that makes the promise above
        // true: the flow is completable with no credentials at all. It cannot
        // fire in production, where `sendEmail` throws on a missing key rather
        // than writing a live sign-in link into a server log.
        if (!features.transactionalEmail && !isProduction) {
          logger.warn("auth.magic_link_not_emailed", {
            to: identifier,
            url,
            hint: "Open this URL to sign in. Set RESEND_API_KEY to deliver it by email instead.",
          });
        }

        await sendEmail({
          to: identifier,
          // A sign-in request carries no session, so the recipient's stored
          // language is unknown at this point — the default locale is correct
          // here, and Phase 5 can look the preference up by address.
          subject: mn.email.magicLink.subject,
          react: MagicLinkEmail({
            url,
            email: identifier,
            expiresInMinutes: MAGIC_LINK_TTL_MINUTES,
          }),
          tags: [{ name: "category", value: "authentication" }],
        });
      },
    }),
  );

  return providers;
}

export const authConfig = {
  adapter: PrismaAdapter(prisma),

  session: {
    strategy: "database",
    maxAge: 30 * 24 * 60 * 60,
    // Sliding expiry: the row is only rewritten once a day, so an active user
    // stays signed in without a database write on every single request.
    updateAge: 24 * 60 * 60,
  },

  pages: {
    signIn: routes.signIn,
    verifyRequest: routes.verifyRequest,
    error: routes.authError,
  },

  providers: buildProviders(),

  callbacks: {
    /**
     * The gate. Runs before a session is issued, on every sign-in attempt.
     * A suspended, banned or soft-deleted account is refused here, which is
     * what makes instant revocation real.
     */
    async signIn({ user }) {
      if (!user.email) return false;

      const existing = await prisma.user.findUnique({
        where: { email: user.email },
        select: { id: true, status: true, deletedAt: true },
      });

      // No row yet — a genuinely new sign-up, which the adapter will create.
      if (!existing) return true;

      if (existing.deletedAt) {
        logger.warn("auth.sign_in_blocked", { reason: "deleted", userId: existing.id });
        return false;
      }

      if (existing.status !== UserStatus.ACTIVE) {
        logger.warn("auth.sign_in_blocked", {
          reason: existing.status,
          userId: existing.id,
        });
        return `${routes.authError}?error=AccessDenied`;
      }

      return true;
    },

    /**
     * Projects the authorisation-relevant columns onto the session. Callers
     * must never have to fetch the user again just to learn their role.
     */
    session({ session, user }) {
      session.user.id = user.id;
      session.user.role = user.role;
      session.user.status = user.status;
      session.user.membershipTier = user.membershipTier;
      session.user.isEmailVerified = user.emailVerified !== null;
      session.user.locale = user.locale;
      return session;
    },
  },

  events: {
    async signIn({ user, isNewUser }) {
      if (!user.id) return;

      try {
        // `next/headers` is only importable from a request scope; this event
        // always runs inside the auth route handler, so the dynamic import is
        // safe and keeps the module loadable from scripts and tests.
        const { headers } = await import("next/headers");
        const headerList = await headers();
        const forwardedFor = headerList.get("x-forwarded-for");
        const ip = forwardedFor?.split(",")[0]?.trim() ?? headerList.get("x-real-ip");

        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date(), lastLoginIpHash: hashIp(ip) },
        });
      } catch (error) {
        // Login telemetry is never worth failing a login for.
        logger.warn("auth.login_telemetry_failed", { error, userId: user.id });
      }

      logger.info("auth.signed_in", { userId: user.id, isNewUser: Boolean(isNewUser) });
    },

    async signOut(message) {
      const userId = "session" in message ? message.session?.userId : undefined;
      logger.info("auth.signed_out", { userId });
    },
  },

  trustHost: env.AUTH_TRUST_HOST,
  secret: env.AUTH_SECRET,
  debug: false,
} satisfies NextAuthConfig;
