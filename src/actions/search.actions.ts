"use server";

import { defineAction } from "@/lib/action";
import { RateLimitPolicy } from "@/lib/rate-limit";
import { comparisonService } from "@/services/comparison.service";
import { searchService } from "@/services/search.service";
import { compareOffersSchema, photoSearchSchema } from "@/validators/search.schema";

/**
 * Photo search.
 *
 * `auth: "user"` because every call spends money. Anonymous search is a real
 * product goal — the schema's nullable `UploadedImage.userId` and its
 * `anonymousKey` exist for it — but shipping it before the abuse controls are
 * proven would expose a paid endpoint to the open internet. Turning it on later
 * is a one-word change here plus the claiming flow.
 *
 * Two limits apply, and they are not redundant. `AI_ANALYSIS` is abuse
 * protection: requests per hour, enforced in Redis, deliberately failing open
 * so a cache outage cannot take the feature down. The free daily allowance
 * inside the service is a *business* limit counted against real rows, and it
 * must not fail open, because every search past it is money spent on someone
 * who has not paid for it.
 */
export const analysePhoto = defineAction({
  name: "search.analyse_photo",
  input: photoSearchSchema,
  auth: "user",
  rateLimit: RateLimitPolicy.AI_ANALYSIS,
  handler: async ({ input, ctx }) =>
    searchService.analysePhoto(
      {
        image: { base64: input.imageBase64, mimeType: input.mimeType },
        hint: input.hint,
      },
      { userId: ctx.user.id, ipHash: ctx.ipHash },
    ),
});

/**
 * Price comparison for an already-identified product.
 *
 * Separate from `analysePhoto` on purpose. Identification is one expensive,
 * non-repeatable call; comparison is a fan-out the customer will legitimately
 * run again — with a broader phrase, after a marketplace timed out — and
 * charging them another AI call to do it would be indefensible. It carries
 * `SEARCH` rather than `AI_ANALYSIS` for the same reason: this endpoint costs
 * us rate-limit budget at eBay and Rakuten, not money at Google.
 *
 * The membership tier comes from the session rather than the client. It selects
 * the commission band, so accepting it as input would let anyone quote
 * themselves the PRO rate.
 */
export const compareOffers = defineAction({
  name: "search.compare_offers",
  input: compareOffersSchema,
  auth: "user",
  rateLimit: RateLimitPolicy.SEARCH,
  handler: async ({ input, ctx }) =>
    comparisonService.compare({
      productId: input.productId,
      query: input.query,
      membershipTier: ctx.user.membershipTier,
    }),
});
