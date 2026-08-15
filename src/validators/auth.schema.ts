import { z } from "zod";

import { mn } from "@/i18n/dictionaries/mn";

/**
 * Auth input schemas.
 *
 * Schemas live in `src/validators` and are imported by both the client form and
 * the Server Action. One definition means client and server can never disagree
 * about what is valid — the class of bug where a form accepts input the backend
 * then rejects with an unhelpful error.
 *
 * Messages are read from the default dictionary rather than written inline.
 * Zod resolves them once at module load, so they cannot be per-request
 * localised here; when a second locale ships, the action layer will map an
 * issue's `code` to a translated message. Sourcing them from the dictionary now
 * means no English string is left stranded in a validator.
 */

const messages = mn.validation;

export const emailSignInSchema = z.object({
  email: z
    .email(messages.emailInvalid)
    .max(254, messages.emailTooLong)
    .transform((value) => value.trim().toLowerCase()),
  /**
   * Where to land after sign-in. Constrained to a site-relative path:
   * accepting an absolute URL here is a textbook open-redirect, letting an
   * attacker send `?callbackUrl=https://evil.example` in a phishing email that
   * genuinely originates from our domain.
   */
  callbackUrl: z
    .string()
    .refine((value) => value.startsWith("/") && !value.startsWith("//"), {
      message: messages.invalidRedirect,
    })
    .optional(),
});

export type EmailSignInInput = z.infer<typeof emailSignInSchema>;

export const oauthProviderSchema = z.enum(["google", "github"]);

export type OAuthProvider = z.infer<typeof oauthProviderSchema>;

/** Shared by the middleware redirect and the sign-in form. */
export function safeCallbackUrl(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
