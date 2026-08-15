import { Locale } from "@prisma/client";
import { z } from "zod";

import { mn } from "@/i18n/dictionaries/mn";

/**
 * Profile input.
 *
 * Imported by both the client form and the Server Action, so the two cannot
 * disagree about what is valid.
 */

const messages = mn.validation;

/**
 * Mongolian numbers are eight digits and are written with spaces, dashes or a
 * `+976` prefix depending on where they were copied from. All four forms are
 * accepted and normalised to digits, because rejecting a number the customer
 * can see is correct on their phone is a support ticket, not a validation win.
 * International numbers are allowed too — customers abroad place orders for
 * family at home.
 */
const phoneSchema = z
  .string()
  .transform((value) => value.replace(/[\s()\-.]/g, ""))
  .refine((value) => value === "" || /^\+?\d{6,15}$/.test(value), messages.phoneInvalid);

/**
 * Note that the schema's input and output shapes are identical — both are all
 * strings. That is deliberate. A text input is `""` when cleared, never `null`,
 * and a schema that transformed `"" → null` would give React Hook Form one type
 * for its fields and the action another, forcing every caller to reconcile
 * them. Collapsing empty to `null` is a persistence concern, so it happens in
 * the action, next to the write.
 */
export const updateProfileSchema = z.object({
  name: z
    .string()
    .max(120, messages.nameTooLong)
    .transform((value) => value.trim()),
  phone: phoneSchema,
  locale: z.enum(Locale),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updatePreferencesSchema = z.object({
  notifyByEmail: z.boolean(),
  notifyInApp: z.boolean(),
  marketingOptIn: z.boolean(),
});

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
