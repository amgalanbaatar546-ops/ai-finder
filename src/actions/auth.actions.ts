"use server";

import { AuthError } from "next-auth";

import { routes } from "@/constants/routes";
import { defineAction } from "@/lib/action";
import { signIn, signOut } from "@/lib/auth";
import { AppError, ErrorCode } from "@/lib/errors";
import { mn } from "@/i18n/dictionaries/mn";
import { RateLimitPolicy } from "@/lib/rate-limit";
import { emailSignInSchema, oauthProviderSchema } from "@/validators/auth.schema";

/**
 * Authentication actions.
 *
 * The email flow returns a result the form can render; the OAuth flow is a
 * redirect by nature and therefore throws Next's redirect signal instead of
 * returning — `defineAction` re-throws that untouched.
 */

/** Sends a magic link. Rate limited per address to protect sending reputation. */
export const requestEmailSignIn = defineAction({
  name: "auth.email_sign_in",
  input: emailSignInSchema,
  auth: "public",
  rateLimit: RateLimitPolicy.AUTH_EMAIL,
  handler: async ({ input, ctx }) => {
    try {
      await signIn("resend", {
        email: input.email,
        redirect: false,
        redirectTo: input.callbackUrl ?? routes.dashboard,
      });
    } catch (error) {
      if (error instanceof AuthError) {
        ctx.logger.warn("auth.email_sign_in_failed", { type: error.type });
        throw new AppError(mn.errors.emailSendFailed, {
          code: ErrorCode.EXTERNAL_SERVICE,
        });
      }
      throw error;
    }

    // Deliberately does not reveal whether the address has an account —
    // otherwise this endpoint becomes a user-enumeration oracle.
    return { email: input.email };
  },
});

export const signInWithProvider = defineAction({
  name: "auth.oauth_sign_in",
  input: oauthProviderSchema,
  auth: "public",
  rateLimit: RateLimitPolicy.AUTH_SIGN_IN,
  handler: async ({ input }) => {
    // Throws NEXT_REDIRECT on success — that is the intended outcome.
    await signIn(input, { redirectTo: routes.dashboard });
    return undefined;
  },
});

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: routes.home });
}
