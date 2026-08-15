import { z } from "zod";

import { mn } from "@/i18n/dictionaries/mn";
// Not `@/providers/ai`: that barrel is server-only, and this schema is imported
// by client forms as well as by the Server Action.
import { SUPPORTED_IMAGE_MIME_TYPES } from "@/providers/ai/types";

/**
 * Photo search input.
 *
 * The image crosses the wire as base64 rather than as a `File`. A Server Action
 * can accept `FormData`, but this payload is validated by the same Zod schema
 * on both sides and goes straight into the provider's `inline_data` field —
 * decoding a `File` to bytes and re-encoding it would be work in both
 * directions for no gain. `serverActions.bodySizeLimit` in `next.config.ts` is
 * the outer guard; the size check here is the one that produces a message a
 * customer can act on.
 */

const messages = mn.validation;

/**
 * 8 MB of *image*, which is roughly 10.7 MB of base64. Matched to
 * `serverActions.bodySizeLimit` so the two limits cannot drift apart and
 * produce an opaque framework error instead of ours.
 */
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4;

export const photoSearchSchema = z.object({
  /** Base64 without the `data:` prefix — the client strips it before sending. */
  imageBase64: z
    .string()
    .min(1, messages.imageRequired)
    .max(MAX_BASE64_LENGTH, messages.imageTooLarge)
    // Rejected here rather than at the provider: a malformed payload would
    // otherwise be discovered by Google, on a call we paid for.
    .refine((value) => /^[A-Za-z0-9+/]+={0,2}$/.test(value), messages.imageInvalid),

  mimeType: z.enum(SUPPORTED_IMAGE_MIME_TYPES, messages.imageUnsupportedType),

  /**
   * Optional customer note. Capped because it reaches a model that bills by the
   * token, and trimmed to nothing rather than sent as whitespace.
   */
  hint: z
    .string()
    .max(200, messages.hintTooLong)
    .transform((value) => value.trim())
    .optional(),
});

export type PhotoSearchInput = z.infer<typeof photoSearchSchema>;

/**
 * Price comparison input.
 *
 * Separate from the identification above because the two are separate requests:
 * identifying a photo is one paid AI call, and comparing prices is a fan-out
 * across marketplaces that a customer may repeat with a different phrase
 * without paying for the vision model again.
 *
 * `query` arrives from the client, which is why it is bounded and trimmed here.
 * It reaches marketplace APIs as a search term — never as SQL, never as markup
 * — but an unbounded string would still let somebody push a megabyte through a
 * dozen upstream services on our rate limit.
 */
export const compareOffersSchema = z.object({
  productId: z.uuid(messages.checkFields),
  query: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().min(1, messages.checkFields).max(200, messages.hintTooLong)),
});

export type CompareOffersInput = z.infer<typeof compareOffersSchema>;
