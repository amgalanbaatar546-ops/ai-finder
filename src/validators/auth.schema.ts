import { z } from "zod";

/**
 * Auth input schemas.
 *
 * Schemas live in `src/validators` and are imported by both the client form and
 * the Server Action. One definition means client and server can never disagree
 * about what is valid — the class of bug where a form accepts input the backend
 * then rejects with an unhelpful error.
 */

export const emailSignInSchema = z.object({
  email: z
    .email("Enter a valid email address.")
    .max(254, "That email address is too long.")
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
      message: "Invalid redirect target.",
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
